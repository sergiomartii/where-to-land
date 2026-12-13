const { test, expect } = require('@playwright/test');

test('la aplicación abre y muestra su nombre', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Ruta Australia' })).toBeVisible();
});

test('el mes de llegada y el presupuesto se aplican al mismo comparador', async ({ page }) => {
  await page.goto('/');
  const comparison = page.getByRole('region', { name: 'Compara destinos y ciudades' });
  const cairns = comparison.getByRole('article').filter({ has: page.getByRole('heading', { name: /Cairns/ }) });
  await expect(cairns.getByText(/404.8 mm de lluvia/)).toBeVisible();

  await comparison.getByText('Presupuesto y otros datos opcionales', { exact: true }).click();
  const budget = comparison.getByRole('spinbutton', { name: 'Presupuesto total del grupo (AUD)' });
  await budget.fill('2000');
  await comparison.getByRole('spinbutton', { name: 'Coste de cuatro semanas en Cairns (AUD)' }).fill('1600');
  await expect(cairns.getByText(/400 AUD/)).toBeVisible();

  await comparison.getByRole('combobox', { name: 'Mes de llegada' }).selectOption('7');
  await expect(cairns.getByText(/33.2 mm de lluvia/)).toBeVisible();
  await expect(cairns.getByText(/400 AUD/)).toBeVisible();
  await expect(budget).toHaveValue('2000');
  await expect(page.getByRole('heading', { name: 'Primer destino', exact: true })).toHaveCount(0);
});
