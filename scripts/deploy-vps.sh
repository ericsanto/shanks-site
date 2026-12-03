#!/usr/bin/env bash
set -euo pipefail

for required in VPS_HOST VPS_SSH_KEY VPS_KNOWN_HOSTS; do
  if [ -z "${!required:-}" ]; then
    printf '::error::Configure o secret %s para o deploy na VPS.\n' "$required" >&2
    exit 1
  fi
done

port="${VPS_SSH_PORT:-22}"
if [[ ! "$port" =~ ^[0-9]{1,5}$ ]] || ((10#$port < 1 || 10#$port > 65535)); then
  printf '::error::VPS_SSH_PORT deve ser uma porta entre 1 e 65535.\n' >&2
  exit 1
fi
if [[ "$VPS_HOST" =~ [[:space:]] ]]; then
  printf '::error::VPS_HOST deve conter apenas o IP ou hostname da VPS.\n' >&2
  exit 1
fi

umask 077
ssh_dir="$(mktemp -d)"
cleanup() {
  status=$?
  trap - EXIT
  rm -rf -- "$ssh_dir"
  exit "$status"
}
trap cleanup EXIT

printf '%s\n' "$VPS_SSH_KEY" | tr -d '\r' > "$ssh_dir/key"
printf '%s\n' "$VPS_KNOWN_HOSTS" | tr -d '\r' > "$ssh_dir/known_hosts"
ssh-keygen -y -P "" -f "$ssh_dir/key" >/dev/null

ssh -T -p "$port" -i "$ssh_dir/key" \
  -o BatchMode=yes \
  -o IdentitiesOnly=yes \
  -o StrictHostKeyChecking=yes \
  -o UserKnownHostsFile="$ssh_dir/known_hosts" \
  -o ConnectTimeout=20 \
  -o ServerAliveInterval=15 \
  -o ServerAliveCountMax=4 \
  "root@$VPS_HOST" 'bash -se' <<'REMOTE'
set -euo pipefail
cd -- "$HOME/shanks-front"
if [ ! -f docker-compose.yml ]; then
  printf 'Arquivo docker-compose.yml nao encontrado em ~/shanks-front.\n' >&2
  exit 1
fi

docker compose -f docker-compose.yml pull
docker compose -f docker-compose.yml up -d
docker compose -f docker-compose.yml ps
REMOTE
