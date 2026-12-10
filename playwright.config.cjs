const { defineConfig } = require('@playwright/test');

const apiURL = 'http://127.0.0.1:8502';
const baseURL = 'http://127.0.0.1:5174';

module.exports = defineConfig({
  testDir: './e2e',
  use: { baseURL },
  webServer: [
    {
      command: '.venv/bin/python -m uvicorn app:app --host 127.0.0.1 --port 8502',
      url: `${apiURL}/api/zones`,
    },
    {
      command: 'npm run dev -- --port 5174 --bypass-lock',
      url: baseURL,
      env: { API_TARGET: apiURL },
    },
  ],
});
