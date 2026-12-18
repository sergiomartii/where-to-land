const { test, expect } = require('@playwright/test');

test('el mapa nacional cambia de zonas por visado, sector y fecha', async ({ page }) => {
  await page.goto('/#visa-map');
  const section = page.getByRole('region', { name: 'Mapa de trabajo elegible en Australia' });
  const canvas = section.getByRole('group', { name: 'Mapa de zonas de trabajo especificado en Australia' });
  const orange = canvas.locator('[data-postcode="2800"]');
  await expect(orange).toHaveClass(/map-match/);

  await section.getByLabel('Código postal del trabajo').fill('2481');
  await section.getByRole('button', { name: 'Buscar código' }).click();
  await expect(section.getByRole('heading', { name: 'Código postal 2481' })).toBeVisible();
  await expect(section.getByText('Coincide con las reglas geográficas del filtro.')).toBeVisible();

  const sector = section.getByRole('combobox', { name: 'Sector de trabajo', exact: true });
  const visa = section.getByLabel('¿Qué visado tienes?');
  await sector.selectOption('fishing');
  await expect(orange).toHaveClass(/map-match/);
  await visa.selectOption('462');
  await expect(orange).toHaveClass(/map-outside/);
  await expect(section.getByText('Zona válida para la extensión según el filtro', { exact: true })).toBeVisible();
  await expect(section.getByText('Zona no válida para la extensión según el filtro', { exact: true })).toBeVisible();
  await expect(canvas.locator('[data-postcode="0800"]')).toHaveClass(/map-match/);
  await expect(sector.locator('option[value="mining"]')).toHaveCount(0);
  await expect(section.getByText('Fuera de las áreas del filtro seleccionado.')).toBeVisible();

  await sector.selectOption('severe_weather');
  await expect(section.getByText(/El código se solapa con un área declarada/)).toBeVisible();
  const workDate = section.getByLabel('Fecha del trabajo');
  await workDate.fill('2021-12-31');
  await expect(canvas.locator('[data-council]')).toHaveCount(0);
  await expect(section.getByText(/carece de una regla aplicable/)).toBeVisible();
  await workDate.fill('2022-01-01');
  await expect(canvas.locator('[data-council]').first()).toBeAttached();

  const view = await canvas.getAttribute('viewBox');
  await section.getByRole('button', { name: 'Acercar mapa' }).click();
  await expect(canvas).not.toHaveAttribute('viewBox', view);
});

test('la lista ordenada modifica las sugerencias y acepta la prioridad de extensión', async ({ page }) => {
  await page.goto('/#destinos');
  await page.getByLabel('Mes de llegada').selectOption('7');
  const section = page.getByRole('region', { name: 'Compara destinos y ciudades' });
  const add = section.getByLabel('Añadir prioridad');
  await add.selectOption('social');
  await add.selectOption('city');
  await section.getByRole('button', { name: 'Quitar Naturaleza' }).click();
  const orderedDestinations = () => section.getByRole('group', { name: 'Destinos ordenados' }).getByRole('heading', { level: 3 }).allTextContents();
  const comesFirst = async (before, after) => {
    const destinations = await orderedDestinations();
    const beforeIndex = destinations.findIndex(title => title.endsWith(before));
    const afterIndex = destinations.findIndex(title => title.endsWith(after));
    return beforeIndex >= 0 && (afterIndex < 0 || beforeIndex < afterIndex);
  };
  await expect.poll(() => comesFirst('Airlie Beach', 'Townsville')).toBe(true);
  await section.getByRole('button', { name: 'Subir Vida urbana' }).click();
  await expect.poll(() => comesFirst('Cairns', 'Airlie Beach')).toBe(true);

  await add.selectOption('extension');
  await section.getByRole('button', { name: 'Subir Trabajar para la extensión' }).click();
  await section.getByLabel('¿Qué visado tienes?').selectOption('462');
  await section.getByLabel('Sector para la extensión').selectOption('hospitality');
  const cairns = section.getByRole('article').filter({ has: page.getByRole('button', { name: 'Detalles de Cairns' }) });
  await expect(cairns.getByRole('link', { name: 'Reglas oficiales del visado' })).toHaveAttribute('href', /homeaffairs/);
  await expect(cairns.getByText(/comprueba las tareas, la dirección exacta y las fechas/)).toBeVisible();
  await section.getByRole('button', { name: 'Detalles de Cairns' }).press('Enter');
  await section.getByText('Fuentes y datos pendientes de Cairns').click();
  await expect(section.getByText(/El código de referencia 4870 figura para turismo y hostelería con la subclase 462/)).toBeVisible();
});

test('las quince localidades del comparador aparecen etiquetadas y abren su código postal', async ({ page }) => {
  await page.goto('/#visa-map');
  const canvas = page.getByRole('group', { name: 'Mapa de zonas de trabajo especificado en Australia' });
  for (const name of ['Cairns', 'Port Douglas', 'Airlie Beach', 'Noosa', 'Byron Bay', 'Orange', 'Sydney CBD', 'Bondi Beach (Sídney)', 'Manly Beach (Sídney)', 'Melbourne', 'Brisbane', 'Gold Coast', 'Townsville', 'Coffs Harbour', 'Port Macquarie']) {
    await expect(canvas.getByRole('button', { name, exact: true })).toBeVisible();
  }
  await canvas.getByText('Port Douglas', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Código postal 4877' })).toBeVisible();
  await canvas.getByRole('button', { name: 'Sydney CBD', exact: true }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Código postal 2000' })).toBeVisible();
  for (const [name, code] of [['Bondi Beach (Sídney)', '2026'], ['Manly Beach (Sídney)', '2095']]) {
    await canvas.getByRole('button', { name, exact: true }).press('Enter');
    await expect(page.getByRole('heading', { name: `Código postal ${code}` })).toBeVisible();
  }
});

test('la localidad seleccionada muestra el presupuesto semanal y sus tarifas de hostal', async ({ page }) => {
  await page.goto('/#visa-map');
  const canvas = page.getByRole('group', { name: 'Mapa de zonas de trabajo especificado en Australia' });
  const map = page.getByRole('region', { name: 'Mapa de trabajo elegible en Australia' });
  const estimate = map.getByRole('region', { name: '¿Cuánto cuesta una semana?' });

  await canvas.getByRole('button', { name: 'Port Douglas', exact: true }).press('Enter');
  await expect(estimate.getByRole('heading', { name: 'Semana en Port Douglas' })).toBeVisible();
  await expect(estimate.getByText('310–428 AUD')).toBeVisible();
  await expect(estimate.getByText('Desde 203 AUD')).toBeVisible();
  await estimate.getByText('Tarifas de referencia y fuente').click();
  await expect(estimate.getByRole('link', { name: 'Port Douglas Backpackers' })).toBeVisible();
  await expect(estimate.getByText(/29 AUD\/noche/)).toBeVisible();

  await canvas.getByRole('button', { name: 'Orange', exact: true }).press('Enter');
  await expect(estimate.getByText('Alojamiento pendiente')).toBeVisible();
  await expect(estimate.getByText('Subtotal sin alojamiento · 107–225 AUD')).toBeVisible();
});
