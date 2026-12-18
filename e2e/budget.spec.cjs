const { test, expect } = require('@playwright/test');

test('compara zonas y recalcula el presupuesto según cómo se mueve la persona', async ({ page }) => {
  await page.goto('/#presupuesto');
  await expect(page.getByRole('heading', { name: 'Sydney CBD', exact: true })).toBeVisible();
  const budget = page.getByRole('spinbutton', { name: 'Presupuesto inicial (AUD)' });
  await budget.fill('2100');
  await expect(page.getByText('Semanas completas sin ingresos: 4', { exact: true })).toBeVisible();

  const transportMode = page.getByLabel('¿Cómo planeas moverte?');
  await transportMode.selectOption('walk');
  await expect(page.locator('.budget-weekly-total').getByText('410 AUD', { exact: true })).toBeVisible();

  await transportMode.selectOption('mixed');
  await expect(page.locator('.budget-weekly-total').getByText('465 AUD', { exact: true })).toBeVisible();
  await page.getByText('Editar costes de Sydney CBD', { exact: true }).click();
  const transport = page.getByRole('spinbutton', { name: 'Transporte semanal en Sydney CBD (AUD)' });
  await transport.fill('50');
  await expect(page.locator('.budget-weekly-total').getByText('460 AUD', { exact: true })).toBeVisible();

  await budget.fill('500');
  await budget.press('Enter');
  await expect(page.getByText(/Te faltan .* para cubrir la instalación y guardar el colchón completo/)).toBeVisible();

  await budget.fill('3000');
  await transportMode.selectOption('public');
  await page.getByLabel('Ciudad para comparar').selectOption('Bondi Beach (Sídney)');
  const arrivalCosts = page.getByRole('region', { name: 'Desglose del dinero al llegar' });
  for (const [label, amount] of [['Alquiler · 7 noches', '500 AUD'],
    ['Colchón para imprevistos', '200 AUD'], ['Total para llegar y guardar la reserva', '815 AUD']]) {
    const row = arrivalCosts.locator('dl > div').filter({ has: page.getByText(label, { exact: true }) });
    await expect(row.getByText(amount, { exact: true })).toBeVisible();
  }
  await expect(page.locator('.budget-totals').getByText('2185 AUD', { exact: true })).toBeVisible();
  await expect(page.getByText('Fianza', { exact: true })).toHaveCount(0);
  await budget.fill('700');
  await expect(page.getByText(/Te faltan 115 AUD/)).toBeVisible();

  const cities = page.getByRole('combobox', { name: 'Ciudad para comparar' });
  for (const [area, rent] of [['Bondi Beach (Sídney)', '500'], ['Manly Beach (Sídney)', '450'], ['Sydney CBD', '330']]) {
    await cities.selectOption(area);
    await page.getByText(`Editar costes de ${area}`, { exact: true }).click();
    await expect(page.getByRole('spinbutton', { name: `Alojamiento semanal en ${area} (AUD)` })).toHaveValue(rent);
  }
  await cities.selectOption('Melbourne');
  await expect(page.getByRole('heading', { name: 'Footscray' })).toBeVisible();
  await cities.selectOption('Brisbane');
  await expect(page.getByRole('heading', { name: 'Chermside' })).toBeVisible();
});

test('presupuesto permite seleccionar un pueblo o ver todos los destinos', async ({ page }) => {
  await page.goto('/#presupuesto');
  const budget = page.getByRole('region', { name: 'Presupuesto y movilidad por zona' });
  const cities = budget.getByRole('combobox', { name: 'Ciudad para comparar' });
  await cities.selectOption('Cairns');
  await expect(budget.getByRole('heading', { name: 'Cairns', exact: true })).toBeVisible();
  await expect(budget.getByText(/Introduce todos los costes/)).toBeVisible();
  await expect(budget.getByText(/Semanas completas/)).toHaveCount(0);
  await budget.getByRole('spinbutton', { name: 'Presupuesto inicial (AUD)' }).fill('1800');
  for (const label of [
    'Alojamiento semanal',
    'Transporte semanal', 'Comida semanal',
  ]) {
    await budget.getByRole('spinbutton', { name: `${label} en Cairns (AUD)` }).fill('100');
  }
  await expect(budget.getByText('Semanas completas sin ingresos: 5')).toBeVisible();

  await cities.selectOption('all');
  await expect(budget.getByRole('heading', { name: 'Sydney CBD', exact: true })).toBeVisible();
  await expect(budget.getByRole('heading', { name: 'Footscray' })).toBeVisible();
  await expect(budget.getByRole('heading', { name: 'Chermside' })).toBeVisible();
  await expect(budget.getByRole('heading', { name: 'Port Douglas', exact: true })).toBeVisible();
  const cairns = budget.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Cairns', exact: true }) });
  await expect(cairns.getByText('Semanas completas sin ingresos: 5')).toBeVisible();
});

test('muestra las referencias de cama sin repetir el presupuesto semanal', async ({ page }) => {
  await page.goto('/#presupuesto');
  const budget = page.getByRole('region', { name: 'Presupuesto y movilidad por zona' });
  const cities = budget.getByRole('combobox', { name: 'Ciudad para comparar' });
  const estimates = budget.getByRole('region', { name: 'Cama en dormitorio compartido' });

  await budget.getByText('Referencias de hostales y precios semanales', { exact: true }).click();
  await expect(estimates.getByText('280–448 AUD')).toBeVisible();
  await expect(estimates.getByText('Comida', { exact: true })).toHaveCount(0);
  await expect(estimates.getByText(/tarifas «desde» más baja y más alta/)).toBeVisible();
  await cities.selectOption('Noosa');
  await expect(estimates.getByText('Desde 455 AUD')).toBeVisible();
  await estimates.getByText('Tarifas de referencia y fuente').click();
  await expect(estimates.getByRole('link', { name: 'Dolphins Beach House' })).toBeVisible();

  await cities.selectOption('Orange');
  await expect(estimates.getByText('Alojamiento pendiente')).toBeVisible();
  await expect(estimates.getByRole('link', { name: 'Campings y cabañas en la zona de Orange' })).toBeVisible();
});

test('separa llegada y semana usando las noches, el tipo de alojamiento y el precio ofrecido', async ({ page }) => {
  await page.goto('/#presupuesto');
  const budget = page.getByRole('region', { name: 'Presupuesto y movilidad por zona' });
  await budget.getByLabel('¿Cuándo llegas?').fill('2027-01-10');
  await budget.getByLabel('Noches de alojamiento inicial').fill('3');
  await expect(budget.getByText(/Salida prevista el 13 ene 2027/)).toBeVisible();
  await budget.getByLabel('Precio semanal de tu alojamiento (AUD)').fill('320.50');
  const totals = budget.locator('.budget-totals');
  const totalRow = label => totals.locator('div').filter({ has: page.getByText(label, { exact: true }) });
  const weeklyTotal = budget.locator('.budget-weekly-total');
  await expect(totalRow('Cuánto tienes').getByText('2000 AUD', { exact: true })).toBeVisible();
  await expect(totalRow('Cuánto necesitas para instalarte').getByText('500,14 AUD', { exact: true })).toBeVisible();
  await expect(totalRow('Cuánto te queda tras apartar el colchón').getByText('1299,86 AUD', { exact: true })).toBeVisible();
  await expect(budget.getByText(/instalarte y guardar tu reserva · 700,14 AUD/)).toBeVisible();
  await expect(weeklyTotal.getByText('445,5 AUD')).toBeVisible();
  const breakdown = budget.locator('dl[aria-label="Desglose semanal"]');
  for (const [label, amount] of [['Alojamiento', '320,5 AUD'], ['Comida', '80 AUD'], ['Transporte', '45 AUD']]) {
    const row = breakdown.locator('div').filter({ has: page.getByText(label, { exact: true }) });
    await expect(row.getByText(amount, { exact: true })).toBeVisible();
  }

  await budget.getByLabel('Días que quieres presupuestar').fill('10');
  const forecast = budget.getByRole('region', { name: 'Previsión de gastos' });
  const forecastSummary = forecast.getByText('Previsión para 10 días · 691,08 AUD', { exact: true });
  await expect(forecastSummary).toBeVisible();
  await expect(forecast.getByText('Alojamiento', { exact: true })).toBeHidden();
  await forecastSummary.click();
  for (const [label, amount] of [['Alojamiento', '512,5 AUD'], ['Transporte', '64,29 AUD'], ['Comida', '114,29 AUD']]) {
    const row = forecast.locator('dl > div').filter({ has: page.getByText(label, { exact: true }) });
    await expect(row.getByText(amount, { exact: true })).toBeVisible();
  }

  const arrivalDetails = budget.getByRole('region', { name: 'Desglose del dinero al llegar' });
  await expect(arrivalDetails.getByText('Hostal antes de alquilar · 3 noches', { exact: true })).toBeVisible();
  await expect(arrivalDetails.getByText('Alquiler · 4 noches', { exact: true })).toBeVisible();
  await budget.getByLabel('Noches de alojamiento inicial').fill('10');
  await expect(arrivalDetails.getByText('Hostal antes de alquilar · 7 noches', { exact: true })).toBeVisible();
  await expect(arrivalDetails.getByText('448 AUD', { exact: true })).toBeVisible();
  await expect(arrivalDetails.getByText(/^Alquiler ·/)).toHaveCount(0);
  await budget.getByLabel('Noches de alojamiento inicial').fill('3');

  await budget.getByLabel('¿Qué alojamiento buscas?').selectOption('private');
  await expect(budget.getByText(/Introduce una tarifa para la habitación privada/)).toBeVisible();
  await expect(totals).toHaveCount(0);
  await budget.getByLabel('Precio semanal de tu alojamiento (AUD)').fill('700');
  await expect(totalRow('Cuánto necesitas para instalarte').getByText('353,58 AUD', { exact: true })).toBeVisible();
  await expect(totalRow('Cuánto te queda tras apartar el colchón').getByText('1446,42 AUD', { exact: true })).toBeVisible();
  await expect(weeklyTotal.getByText('825 AUD')).toBeVisible();
  await expect(arrivalDetails.getByText('34,29 AUD', { exact: true })).toBeVisible();
  await expect(arrivalDetails.getByText('19,29 AUD', { exact: true })).toBeVisible();

  await budget.getByLabel('Noches de alojamiento inicial').fill('0');
  await expect(totalRow('Cuánto necesitas para instalarte').getByText('0 AUD', { exact: true })).toBeVisible();
  await expect(totalRow('Cuánto te queda tras apartar el colchón').getByText('1800 AUD', { exact: true })).toBeVisible();
});
