#!/usr/bin/env bash
set -euo pipefail

image="${1:-shanks-site:ci}"
suffix="${GITHUB_RUN_ID:-$$}"
network="shanks-proxy-ci-$suffix"
site_a="shanks-proxy-site-a-$suffix"
site_b="shanks-proxy-site-b-$suffix"
nginx="shanks-proxy-nginx-$suffix"
caddy="shanks-proxy-caddy-$suffix"
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
workdir="$(mktemp -d)"

cleanup() {
  status=$?
  if [ "$status" -ne 0 ]; then
    docker logs "$nginx" || true
    docker logs "$caddy" || true
  fi
  for container in "$caddy" "$nginx" "$site_a" "$site_b"; do
    docker rm -f "$container" >/dev/null 2>&1 || true
  done
  docker network rm "$network" >/dev/null 2>&1 || true
  rm -rf -- "$workdir"
  trap - EXIT
  exit "$status"
}
trap cleanup EXIT

docker compose -f "$root/compose.yaml" config --quiet
docker compose -f "$root/deploy/proxy/compose.yaml" config --quiet
docker network create "$network" >/dev/null

# A configuracao central deve ser valida mesmo antes de subir a aplicacao.
docker run --rm --network "$network" \
  -v "$root/deploy/proxy/nginx:/etc/nginx/conf.d:ro" \
  nginx:stable-alpine nginx -t
docker run --rm \
  -v "$root/deploy/proxy/caddy:/etc/caddy:ro" \
  caddy:2-alpine caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile

docker run --detach --rm --name "$site_a" --network "$network" \
  --network-alias shanks-site "$image" >/dev/null
docker run --detach --rm --name "$nginx" --network "$network" \
  --network-alias nginx-central \
  -v "$root/deploy/proxy/nginx:/etc/nginx/conf.d:ro" nginx:stable-alpine >/dev/null

# Na CI, testa o encaminhamento por HTTP sem emitir certificado para o dominio.
# A configuracao HTTPS de producao ja foi validada acima.
sed 's/^shanks\.com\.br {/:80 {/' \
  "$root/deploy/proxy/caddy/Caddyfile" > "$workdir/Caddyfile"
docker run --detach --rm --name "$caddy" --network "$network" \
  --publish 127.0.0.1:18080:80 \
  -v "$workdir/Caddyfile:/etc/caddy/Caddyfile:ro" caddy:2-alpine >/dev/null

fetch() {
  curl --fail --silent --show-error --retry 15 --retry-delay 1 \
    --retry-connrefused --retry-all-errors -H 'Host: shanks.com.br' \
    "http://127.0.0.1:18080$1"
}
fetch / > "$workdir/home.html"
grep -q 'SHANKS' "$workdir/home.html"
fetch /docs/primeiros-passos/ > "$workdir/guide.html"
grep -q 'sudo shanks start' "$workdir/guide.html"

status="$(curl --silent --show-error -H 'Host: desconhecido.invalid' \
  --output /dev/null --write-out '%{http_code}' http://127.0.0.1:18080/)"
test "$status" = 404

# Mantem a segunda replica viva para garantir outro IP, depois remove a primeira.
docker run --detach --rm --name "$site_b" --network "$network" \
  --network-alias shanks-site "$image" >/dev/null
docker rm -f "$site_a" >/dev/null
fetch / > "$workdir/after-recreation.html"
grep -q 'SHANKS' "$workdir/after-recreation.html"

printf 'Proxy validado: Caddy -> Nginx central -> site; rotas e troca do backend sem reload.\n'
