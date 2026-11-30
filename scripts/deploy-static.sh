#!/usr/bin/env bash
set -Eeuo pipefail

# Deploy Vite SPA static build to tulivu-systems (Lightsail).
# Usage:
#   ./scripts/deploy-static.sh prod
#   ./scripts/deploy-static.sh dev
# Requires SSH access to tulivu-systems (key/path via SSH_KEY/SSH_HOST/SSH_USER).

ENV_NAME="${1:-}"
case "$ENV_NAME" in
  prod)
    TARGET_DIR="/home/ubuntu/www/prod"
    VITE_API_BASE_URL="${VITE_API_BASE_URL:-https://api.tulivu.app}"
    ;;
  dev)
    TARGET_DIR="/home/ubuntu/www/dev"
    VITE_API_BASE_URL="${VITE_API_BASE_URL:-https://dev-api.tulivu.app}"
    ;;
  *)
    echo "Usage: $0 <prod|dev>" >&2
    exit 1
    ;;
esac

SSH_HOST="${SSH_HOST:-16.147.139.144}"
SSH_USER="${SSH_USER:-ubuntu}"
SSH_KEY="${SSH_KEY:-$HOME/.ssh/tulivu-ssh.pem}"
SSH_OPTS=(-i "$SSH_KEY" -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null)

echo "[deploy-static] building $ENV_NAME with VITE_API_BASE_URL=$VITE_API_BASE_URL"
pnpm install --frozen-lockfile --prod=false
VITE_API_BASE_URL="$VITE_API_BASE_URL" pnpm build

echo "[deploy-static] deploying to $SSH_USER@$SSH_HOST:$TARGET_DIR"
ssh "${SSH_OPTS[@]}" "$SSH_USER@$SSH_HOST" "mkdir -p '$TARGET_DIR' && rm -rf '$TARGET_DIR'/*"
scp "${SSH_OPTS[@]}" -r dist/client/* "$SSH_USER@$SSH_HOST:$TARGET_DIR/"

echo "[deploy-static] done: $ENV_NAME -> $TARGET_DIR"
