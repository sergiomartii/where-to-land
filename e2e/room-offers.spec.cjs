const { test, expect } = require('@playwright/test');

test('el presupuesto móvil muestra el campo manual y el desglose sin la sección de ofertas', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const navigation = page.getByRole('navigation', { name: 'Secciones de Where to Land' });
  await navigation.getByRole('link', { name: 'Presupuesto', exact: true }).click();
  await expect(page).toHaveURL(/#presupuesto$/);
  await expect(page.getByLabel('Precio semanal de tu alojamiento (AUD)')).toBeVisible();
  await expect(page.getByLabel('Desglose semanal')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Ofertas de habitaciones' })).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
