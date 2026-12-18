// PM2 process file. Backend is ESM ("type": "module"), so this must stay .cjs.
// Start:   pm2 start ecosystem.config.cjs
// Reload:  pm2 reload ecosystem.config.cjs --update-env
const path = require('path');
const fs = require('fs');

// several processes only work when they share Redis, so both settings are read from Backend/.env
const envFile = path.join(__dirname, 'Backend', '.env');
const setting = (key) => (fs.existsSync(envFile) ? (fs.readFileSync(envFile, 'utf8').match(new RegExp(`^${key}=(.*)$`, 'm')) || [])[1] || '' : '').trim();
const instances = setting('REDIS_URL') ? Number(setting('WEB_INSTANCES')) || 1 : 1;

module.exports = {
  apps: [
    {
      name: 'astrology-samadhan-api',
      cwd: path.join(__dirname, 'Backend'),
      script: 'server.js',
      instances,
      exec_mode: instances > 1 ? 'cluster' : 'fork',
      env: { NODE_ENV: 'production' },
      autorestart: true,
      max_restarts: 10,
      restart_delay: 3000,
      max_memory_restart: '500M',
      kill_timeout: 12000, // server.js graceful shutdown allows 10s
      time: true,
    },
  ],
};
