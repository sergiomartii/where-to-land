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

  const cities = page.getByRole('radiogroup', { name: 'Ciudad para comparar' });
  await cities.getByText('Melbourne', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Footscray' })).toBeVisible();
  await cities.getByText('Brisbane', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Chermside' })).toBeVisible();
});
