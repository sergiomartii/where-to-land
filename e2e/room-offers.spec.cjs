const { test, expect } = require('@playwright/test');

test('guarda precios por destino, compara Flatmates y Facebook y restaura las ofertas al recargar', async ({ page }) => {
  await page.goto('/');
  const budget = page.getByRole('region', { name: 'Presupuesto y movilidad por zona' });
  const cities = budget.getByRole('combobox', { name: 'Ciudad para comparar' });
  const offers = budget.getByRole('region', { name: 'Ofertas de habitaciones' });
  await expect(cities.locator('option')).toHaveCount(10);
  await cities.selectOption('Cairns');

  async function save({ neighborhood, source, price, bills }) {
    await offers.getByRole('textbox', { name: 'Barrio' }).fill(neighborhood);
    await offers.getByRole('combobox', { name: 'Fuente de la oferta' }).selectOption(source);
    await offers.getByRole('spinbutton', { name: 'Precio semanal (AUD)' }).fill(price);
    await offers.getByLabel('Fecha de la oferta').fill('2026-12-10');
    await offers.getByRole('combobox', { name: '¿Incluye gastos?' }).selectOption(bills);
    await offers.getByRole('button', { name: 'Guardar oferta' }).click();
  }

  await save({ neighborhood: 'Cairns North', source: 'Flatmates', price: '310.50', bills: 'included' });
  await save({ neighborhood: 'Westcourt', source: 'Facebook', price: '285', bills: 'excluded' });
  const rows = offers.getByRole('row');
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(1)).toContainText('Westcourt');
  await expect(rows.nth(1)).toContainText('Facebook');
  await expect(rows.nth(1)).toContainText('Aparte');
  await expect(rows.nth(2)).toContainText('310,50');
  await expect(rows.nth(2)).toContainText('Incluidos');
  await expect(rows.nth(2)).toContainText('10/12/2026');

  await cities.selectOption('Melbourne');
  await expect(offers.getByText('Todavía no hay ofertas guardadas para esta selección.')).toBeVisible();

  await page.reload();
  await cities.selectOption('all');
  await expect(offers.getByRole('combobox', { name: 'Destino de la oferta' }).locator('option')).toHaveCount(9);
  await expect(rows).toHaveCount(3);
  await expect(rows.nth(1)).toContainText('Cairns');
  await expect(rows.nth(1)).toContainText('Westcourt');
});

test('la navegación y el formulario de ofertas encajan en una pantalla móvil', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const navigation = page.getByRole('navigation', { name: 'Secciones de Ruta Australia' });
  await navigation.getByRole('link', { name: 'Presupuesto', exact: true }).click();
  await expect(page).toHaveURL(/#presupuesto$/);
  await page.getByRole('link', { name: 'Ir a ofertas de habitaciones' }).click();
  await expect(page).toHaveURL(/#ofertas$/);
  await expect(page.getByRole('button', { name: 'Guardar oferta' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
