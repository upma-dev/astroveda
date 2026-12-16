// PM2 process file. Backend is ESM ("type": "module"), so this must stay .cjs.
// Start:   pm2 start ecosystem.config.cjs
// Reload:  pm2 reload ecosystem.config.cjs --update-env
const path = require('path');

module.exports = {
  apps: [
    {
      name: 'astrology-samadhan-api',
      cwd: path.join(__dirname, 'Backend'),
      script: 'server.js',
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
