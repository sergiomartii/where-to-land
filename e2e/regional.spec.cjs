const { test, expect } = require('@playwright/test');

test('el mes reordena los destinos y muestra fuentes y datos pendientes', async ({ page }) => {
  await page.goto('/#destinos');
  const comparison = page.getByRole('region', { name: 'Compara destinos y ciudades' });
  const results = comparison.getByRole('group', { name: 'Destinos ordenados' });
  const headings = results.getByRole('heading', { level: 3 });
  await expect(headings).toHaveCount(5);
  await expect(comparison.getByRole('heading', { name: 'Tu top de ciudades' })).toBeVisible();
  const topCard = results.getByRole('article').first();
  const photo = topCard.locator('img');
  await photo.scrollIntoViewIfNeeded();
  await expect.poll(() => photo.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await expect(topCard.getByText(/Clima en esta época del año/)).toBeHidden();
  await topCard.locator('.destination-cover').hover();
  await expect(topCard.getByText(/Clima en esta época del año/)).toBeVisible();
  const scores = topCard.getByRole('region', { name: 'Puntuaciones del destino' });
  await expect(scores.getByRole('img', { name: '5 de 5 estrellas' })).toBeVisible();
  await expect(scores.getByText('Naturaleza', { exact: true })).toBeVisible();
  await expect(scores.getByText('Ahorro', { exact: true })).toHaveCount(0);
  await topCard.getByRole('button').press('Enter');
  await comparison.getByLabel('Añadir prioridad').selectOption('savings');
  await expect(scores.getByText('Ahorro', { exact: true })).toBeVisible();
  await expect(scores.getByText('Sin datos', { exact: true })).toBeVisible();
  await comparison.getByRole('button', { name: 'Quitar Ahorro' }).click();
  await expect(comparison.getByText(/Las cinco mejores opciones de 15/)).toBeVisible();
  await expect(results.getByRole('heading', { name: /Port Macquarie/ })).toBeVisible();
  await expect(results.getByRole('heading', { name: /Darwin/ })).toHaveCount(0);

  await comparison.getByLabel('Añadir prioridad').selectOption('work');
  await comparison.getByRole('button', { name: 'Quitar Naturaleza' }).click();
  await expect(comparison.getByRole('combobox', { name: 'Sector de trabajo', exact: true })).toHaveCount(0);
  const first = results.getByRole('heading', { level: 3 }).first();
  await expect(first).toHaveText('1. Orange');
  const orange = comparison.getByRole('article').filter({ has: page.getByRole('heading', { name: '1. Orange' }) });
  await orange.getByRole('button', { name: 'Detalles de Orange' }).press('Enter');
  await orange.getByText('Fuentes y datos pendientes de Orange').click();
  await expect(orange.getByRole('link', { name: /Bureau of Meteorology/ })).toBeVisible();
  await expect(orange.getByText('Disponibilidad real de alojamiento y vacantes de empleo.')).toBeVisible();

  await page.getByRole('combobox', { name: 'Mes de llegada' }).selectOption('7');
  await expect(first).toHaveText('1. Airlie Beach');
  await results.getByRole('button', { name: 'Detalles de Airlie Beach' }).press('Enter');
  const workRating = results.getByRole('article').first().locator('.rating-row')
    .filter({ has: page.getByText('Trabajo', { exact: true }) });
  await expect(workRating.getByText('Sin datos', { exact: true })).toBeVisible();
  await expect(headings).toHaveCount(5);
});
