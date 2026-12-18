#!/usr/bin/env bash
# Run on the server as root:  ./deploy.sh
# Pulls the latest code, installs, builds and restarts. Stops at the first step that fails; the old website stays.
set -euo pipefail

main() {
  APP=/root/astroveda
  WEB=/home/astro/htdocs/astrologysamadhan.com
  PM2_APP=astrology-samadhan-api

  cd "$APP"
  echo "==> code";     git pull --ff-only origin main
  echo "==> backend";  (cd Backend && npm ci --omit=dev)
  echo "==> frontend"; (cd Frontend && npm ci && npm run build)
  echo "==> website";  rsync -a --delete Frontend/dist/ "$WEB/" && chown -R astro:astro "$WEB"

  # WEB_INSTANCES in Backend/.env (needs REDIS_URL) says how many processes should run
  echo "==> restart"
  WANT=$(node -p "require('./ecosystem.config.cjs').apps[0].instances")
  HAVE=$(pm2 jlist 2>/dev/null | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{try{console.log(JSON.parse(s.slice(s.indexOf('[{'))).filter(p=>p.name==='$PM2_APP').length)}catch{console.log(0)}})")
  if [ "$WANT" = "$HAVE" ]; then
    pm2 reload ecosystem.config.cjs --update-env
  else
    pm2 delete "$PM2_APP" || true
    pm2 start ecosystem.config.cjs
  fi
  pm2 save

  PORT=$(grep -E '^PORT=' Backend/.env | tail -1 | cut -d= -f2 | tr -d '\r')
  sleep 8
  for i in 1 2 3 4 5 6; do curl -fs "http://127.0.0.1:${PORT:-5000}/api/v1/health" >/dev/null && break; sleep 5; done
  curl -fsS "http://127.0.0.1:${PORT:-5000}/api/v1/health" && echo && echo "DEPLOY OK ($WANT process)"
}
main "$@"  # the whole script is read before it runs, so git pull may safely change this file
