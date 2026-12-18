const { test, expect } = require('@playwright/test');

test('el comparador actualiza su top cinco sin consultar la IA', async ({ page }) => {
  const aiRequests = [];
  page.on('request', request => {
    if (new URL(request.url()).pathname === '/api/regional/recommendation') aiRequests.push(request);
  });
  await page.goto('/#destinos');
  const results = page.getByRole('group', { name: 'Destinos ordenados' });
  await expect(results.getByRole('heading', { level: 3 })).toHaveCount(5);
  await page.getByLabel('Mes de llegada').selectOption('7');
  await expect(results.getByRole('heading', { level: 3 })).toHaveCount(5);
  await expect(page.getByRole('button', { name: /afinar con ia/i })).toHaveCount(0);
  expect(aiRequests).toHaveLength(0);
});
