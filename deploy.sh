#!/usr/bin/env bash
# Run on the server as root:  bash /root/astroveda/deploy.sh
# Pulls the latest code, installs, builds and restarts. Stops at the first step that fails; the old website stays.
set -euo pipefail

APP=/root/astroveda
WEB=/home/astro/htdocs/astrologysamadhan.com
PM2_APP=astrology-samadhan-api

cd "$APP"
echo "==> code";      git pull --ff-only origin main
echo "==> backend";   (cd Backend && npm ci --omit=dev)
echo "==> frontend";  (cd Frontend && npm ci && npm run build)
echo "==> website";   rsync -a --delete Frontend/dist/ "$WEB/" && chown -R astro:astro "$WEB"
echo "==> restart";   pm2 restart "$PM2_APP" --update-env && pm2 save

PORT=$(grep -E '^PORT=' Backend/.env | tail -1 | cut -d= -f2 | tr -d '\r')
sleep 6
curl -fsS "http://127.0.0.1:${PORT:-5000}/api/v1/health" && echo && echo "DEPLOY OK"
