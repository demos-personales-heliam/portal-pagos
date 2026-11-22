// Playwright levanta el portal con PAGOS_API_URL: el mock de Microcks en la prueba de contrato
// y el pagos-api real en la prueba de integración. SUITE nombra la carpeta de reportes.
const { defineConfig, devices } = require('@playwright/test');

const suite = process.env.SUITE || 'pruebas';

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [
    ['list'],
    ['json', { outputFile: `build/${suite}/resultados.json` }],
    ['html', { outputFolder: `build/${suite}/html`, open: 'never' }],
  ],
  outputDir: `build/${suite}/test-results`,
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node server.js',
    url: 'http://localhost:3000',
    reuseExistingServer: false,
    env: { PAGOS_API_URL: process.env.PAGOS_API_URL || 'http://localhost:8080' },
  },
});
