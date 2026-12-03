#!/usr/bin/env bash
set -euo pipefail

image="${1:-shanks-site:ci}"
container="shanks-site-smoke-${GITHUB_RUN_ID:-$$}"
workdir="$(mktemp -d)"

cleanup() {
  status=$?
  if [ "$status" -ne 0 ]; then
    docker logs "$container" || true
  fi
  docker rm -f "$container" >/dev/null 2>&1 || true
  rm -rf "$workdir"
  trap - EXIT
  exit "$status"
}
trap cleanup EXIT

docker run --detach --rm --name "$container"   --publish 127.0.0.1:8080:80 "$image" >/dev/null

curl --fail --silent --show-error --retry 15 --retry-delay 1   --retry-connrefused --retry-all-errors   http://127.0.0.1:8080/healthz >/dev/null

docker exec "$container" nginx -t
curl --fail --silent --show-error http://127.0.0.1:8080/ > "$workdir/home.html"
grep -q 'SHANKS' "$workdir/home.html"
curl --fail --silent --show-error   http://127.0.0.1:8080/docs/primeiros-passos/ > "$workdir/guide.html"
grep -q 'sudo shanks start' "$workdir/guide.html"
curl --fail --silent --show-error   http://127.0.0.1:8080/examples/config.yml > "$workdir/config.yml"
grep -q 'namenode:' "$workdir/config.yml"
curl --fail --silent --show-error   http://127.0.0.1:8080/images/grafana/terasort-5gb-rede.jpg > "$workdir/grafana.jpg"
test -s "$workdir/grafana.jpg"
status="$(curl --silent --show-error --output /dev/null --write-out '%{http_code}'   http://127.0.0.1:8080/pagina-inexistente-ci/)"
test "$status" = 404
printf 'Imagem validada: Nginx, healthcheck, home, documentação, downloads, Grafana e 404.\n'
