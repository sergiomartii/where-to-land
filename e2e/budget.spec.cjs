const { test, expect } = require('@playwright/test');

test('compara zonas y recalcula el presupuesto según cómo se mueve la persona', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Sydney CBD' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Parramatta' })).toBeVisible();
  await expect(page.getByText('Semanas completas sin ingresos: 4', { exact: true })).toBeVisible();

  const modes = page.getByRole('radiogroup', { name: 'Cómo planeas moverte al llegar' });
  await modes.getByText('Con coche', { exact: true }).click();
  await expect(page.getByText('Instalación: 800 AUD · Gasto semanal: 330 AUD')).toBeVisible();
  await expect(page.getByText('Semanas completas sin ingresos: 3', { exact: true })).toBeVisible();

  await page.getByText('Editar costes de Parramatta', { exact: true }).click();
  const transport = page.getByRole('spinbutton', { name: 'Transporte semanal en Parramatta (AUD)' });
  await transport.fill('50');
  await transport.press('Enter');
  await expect(page.getByText('Instalación: 800 AUD · Gasto semanal: 280 AUD')).toBeVisible();

  const budget = page.getByRole('spinbutton', { name: 'Presupuesto inicial (AUD)' });
  await budget.fill('500');
  await budget.press('Enter');
  await expect(page.getByText('Todas las zonas comparadas superan tu presupuesto al reservar el colchón.')).toBeVisible();

  const cities = page.getByRole('combobox', { name: 'Ciudad para comparar' });
  await cities.selectOption('Melbourne');
  await expect(page.getByRole('heading', { name: 'Footscray' })).toBeVisible();
  await cities.selectOption('Brisbane');
  await expect(page.getByRole('heading', { name: 'Chermside' })).toBeVisible();
});

test('presupuesto permite seleccionar un pueblo o ver todos los destinos', async ({ page }) => {
  await page.goto('/');
  const budget = page.getByRole('region', { name: 'Presupuesto y movilidad por zona' });
  const cities = budget.getByRole('combobox', { name: 'Ciudad para comparar' });
  await cities.selectOption('Cairns');
  await expect(budget.getByRole('heading', { name: 'Cairns', exact: true })).toBeVisible();
  await expect(budget.getByText(/Introduce todos los costes/)).toBeVisible();
  await expect(budget.getByText(/Semanas completas/)).toHaveCount(0);
  for (const label of [
    'Alojamiento temporal al llegar', 'Fianza', 'Alquiler semanal',
    'Transporte semanal', 'Gastos básicos semanales',
  ]) {
    await budget.getByRole('spinbutton', { name: `${label} en Cairns (AUD)` }).fill('100');
  }
  await expect(budget.getByText('Semanas completas sin ingresos: 5')).toBeVisible();

  await cities.selectOption('all');
  await expect(budget.getByRole('heading', { name: 'Sydney CBD' })).toBeVisible();
  await expect(budget.getByRole('heading', { name: 'Footscray' })).toBeVisible();
  await expect(budget.getByRole('heading', { name: 'Chermside' })).toBeVisible();
  await expect(budget.getByRole('heading', { name: 'Port Douglas', exact: true })).toBeVisible();
  const cairns = budget.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Cairns', exact: true }) });
  await expect(cairns.getByText('Semanas completas sin ingresos: 5')).toBeVisible();
});

test('actualiza el presupuesto semanal por destino y distingue el alojamiento pendiente', async ({ page }) => {
  await page.goto('/');
  const budget = page.getByRole('region', { name: 'Presupuesto y movilidad por zona' });
  const cities = budget.getByRole('combobox', { name: 'Ciudad para comparar' });
  const estimates = budget.getByRole('region', { name: '¿Cuánto cuesta una semana?' });

  await expect(estimates.getByText('387–673 AUD')).toBeVisible();
  await cities.selectOption('Noosa');
  await expect(estimates.getByText('562–680 AUD')).toBeVisible();
  await expect(estimates.getByText('Desde 455 AUD')).toBeVisible();
  await estimates.getByText('Tarifas de referencia y fuente').click();
  await expect(estimates.getByRole('link', { name: 'Dolphins Beach House' })).toBeVisible();

  await budget.getByRole('radio', { name: 'Con coche' }).check();
  await expect(estimates.getByText('627–760 AUD')).toBeVisible();

  await cities.selectOption('Orange');
  await expect(estimates.getByText('Alojamiento pendiente')).toBeVisible();
  await expect(estimates.getByText('Subtotal sin alojamiento · 172–305 AUD')).toBeVisible();
  await expect(estimates.getByRole('link', { name: 'Campings y cabañas en la zona de Orange' })).toBeVisible();
});
