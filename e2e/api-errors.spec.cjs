const { test, expect } = require('@playwright/test');

test('un error 500 mantiene los importes y permite reintentar el cálculo', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Semanas completas sin ingresos: 4')).toBeVisible();

  await page.route('**/api/budget/compare', route => route.fulfill({ status: 500 }), { times: 1 });
  const budget = page.getByRole('spinbutton', { name: 'Presupuesto inicial (AUD)' });
  await budget.fill('2250');
  await expect(page.getByRole('alert')).toContainText('No se pudo calcular el presupuesto');
  await expect(page.getByRole('alert')).toContainText('El último resultado está pendiente de actualizar');
  await expect(budget).toHaveValue('2250');
  await expect(page.getByText('Semanas completas sin ingresos: 4')).toBeVisible();

  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('Semanas completas sin ingresos: 5')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('una petición sin respuesta agota el plazo y la pantalla permite reintentar', async ({ page }) => {
  await page.goto('/');
  const comparison = page.getByRole('region', { name: 'Compara destinos y ciudades' });
  const cairns = comparison.getByRole('article').filter({ has: page.getByRole('heading', { name: /Cairns/ }) });
  await expect(cairns.getByText(/404.8 mm de lluvia/)).toBeVisible();

  let release;
  const stalled = new Promise(resolve => { release = resolve; });
  await page.route('**/api/regional/compare', async route => {
    await stalled;
    await route.abort();
  }, { times: 1 });

  const month = page.getByRole('combobox', { name: 'Mes de llegada' });
  try {
    await month.selectOption('7');
    await expect(page.getByRole('alert')).toContainText(
      'No se pudo comparar los destinos regionales', { timeout: 8000 },
    );
    await expect(month).toHaveValue('7');
    await expect(page.getByRole('heading', { name: 'Presupuesto y movilidad por zona' })).toBeVisible();
    await expect(page.getByRole('alert')).toContainText('El último resultado está pendiente de actualizar');
  } finally {
    release();
  }
  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(cairns.getByText(/33.2 mm de lluvia/)).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});
