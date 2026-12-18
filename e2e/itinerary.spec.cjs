const { test, expect } = require('@playwright/test');

test('un enlace antiguo a la ruta abre la portada centrada en la próxima llegada', async ({ page }) => {
  await page.goto('/#ruta');
  await expect(page.getByRole('heading', { name: 'Where to Land' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Ruta por etapas/ })).toHaveCount(0);
  await page.getByRole('link', { name: /Compara destinos/ }).click();
  const comparison = page.getByRole('region', { name: 'Compara destinos y ciudades' });
  await expect(comparison.getByText(/primera llegada o tu próxima mudanza/)).toBeVisible();
  await expect(comparison.getByRole('group', { name: 'Destinos ordenados' }).getByRole('heading')).toHaveCount(5);
});
