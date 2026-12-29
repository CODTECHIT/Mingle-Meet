module.exports = {
  apps: [
    {
      name: 'mingle-api',
      script: 'dist/index.js',
      cwd: '/var/www/mingle-api',
      instances: 2,
      exec_mode: 'cluster',
      autorestart: true,
      watch: false,
      max_memory_restart: '450M',
      env: {
        NODE_ENV: 'production',
        PORT: 4000,
      },
    },
  ],
};
