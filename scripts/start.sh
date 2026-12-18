#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
if ! test -f backend/target/apartment-1.0.0.jar; then
 (cd frontend && npm ci && npm run build)
 (cd backend && mvn clean verify)
fi
mkdir -p data
if ! test -f data/secrets.properties; then
 if test -f data/guide.enc; then echo "Restore the original key before starting."; exit 1; fi
 key=$(openssl rand -base64 32)
 pass=$(openssl rand -hex 24)
 printf 'APP_KEY=%s\nADMIN_PASSWORD=%s\n' "$key" "$pass" > data/secrets.properties
fi
echo 'http://127.0.0.1:3000/#/admin — admin — ADMIN_PASSWORD in data/secrets.properties'
exec java -jar backend/target/apartment-1.0.0.jar --spring.config.additional-location=file:./data/secrets.properties
