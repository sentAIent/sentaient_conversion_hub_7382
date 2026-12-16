module.exports = {
  apps: [
    {
      name: 'avatar-studio-next',
      script: 'npm',
      args: 'start',
      cwd: './',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      }
    },
    {
      name: 'avatar-voice-backend',
      script: 'venv/bin/python',
      args: 'main.py',
      cwd: './voice-backend',
      env: {
        PORT: 3002
      }
    }
  ]
};
