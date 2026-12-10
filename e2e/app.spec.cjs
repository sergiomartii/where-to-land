const { test, expect } = require('@playwright/test');

test('la aplicación abre y muestra su nombre', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Ruta Australia' })).toBeVisible();
});

test('cambiar de enero a julio actualiza el destino y el motivo', async ({ page }) => {
  await page.goto('/');
  const destination = page.getByRole('heading', { name: /Destino sugerido/ });

  await expect(destination).toContainText('Melbourne');
  await expect(page.getByText('En enero, la precipitación media es de 40 mm en Melbourne y 466 mm en Darwin.')).toBeVisible();

  await page.getByRole('combobox', { name: 'Mes de llegada' }).click();
  await page.getByRole('option', { name: 'Julio', exact: true }).click();

  await expect(destination).toContainText('Darwin');
  await expect(page.getByText('En julio, la precipitación media es de 1 mm en Darwin y 39 mm en Melbourne.')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Bureau of Meteorology' })).toBeVisible();
});
