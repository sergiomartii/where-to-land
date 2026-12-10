const { defineConfig } = require('@playwright/test');

const baseURL = 'http://127.0.0.1:8502';

module.exports = defineConfig({
  testDir: './e2e',
  use: { baseURL },
  webServer: {
    command: '.venv/bin/python -m streamlit run app.py --server.headless=true --server.address=127.0.0.1 --server.port=8502 --browser.gatherUsageStats=false',
    url: baseURL,
    timeout: 30_000,
  },
});
