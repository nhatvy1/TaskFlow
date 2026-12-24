module.exports = {
  apps: [
    {
      name: 'api-kanban',
      script: './dist/main.js',
      instances: '2',
      exec_mode: 'cluster',
      env_production: {
        NODE_ENV: 'production',
      },
    },
  ],
}
