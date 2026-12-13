const { test, expect } = require('@playwright/test');

test('la ruta usa el perfil, conserva la etapa iniciada y protege el colchón al recalcular', async ({ page }) => {
  await page.goto('/');
  const comparison = page.getByRole('region', { name: 'Compara destinos y ciudades' });
  const route = comparison.getByRole('region', { name: 'Tu ruta por etapas' });
  await expect(route.getByText('Introduce tu presupuesto para obtener una ruta.')).toBeVisible();

  await comparison.getByRole('combobox', { name: 'Mes de llegada' }).selectOption('7');
  await comparison.getByLabel('Añadir prioridad').selectOption('work');
  await comparison.getByRole('button', { name: 'Subir Trabajo' }).click();
  const sector = comparison.getByRole('combobox', { name: 'Sector de trabajo' });
  await sector.selectOption('hospitality');

  await comparison.getByText('Presupuesto y otros datos opcionales', { exact: true }).click();
  await comparison.getByRole('spinbutton', { name: 'Colchón total del grupo (AUD)' }).fill('500');
  for (const [city, cost] of [['Cairns', '1600'], ['Airlie Beach', '1200'], ['Orange', '600']]) {
    await comparison.getByRole('spinbutton', { name: `Coste de cuatro semanas en ${city} (AUD)` }).fill(cost);
  }

  await route.getByRole('spinbutton', { name: 'Año de llegada' }).fill('2027');
  await route.getByRole('spinbutton', { name: 'Estimación por traslado, por persona (AUD)' }).fill('200');
  await route.getByRole('spinbutton', { name: 'Presupuesto para la ruta (AUD)' }).fill('10000');
  await expect(route.getByRole('heading', { name: 'Empezar en Cairns' })).toBeVisible();
  await route.getByRole('button', { name: 'Marcar como iniciada' }).click();

  await sector.selectOption('harvest');
  await route.getByRole('spinbutton', { name: 'Saldo para las etapas pendientes (AUD)' }).fill('1400');
  await expect(route.getByRole('heading', { name: 'Etapa iniciada en Cairns' })).toBeVisible();
  await expect(route.getByRole('heading', { name: 'Trasladarte a Orange' })).toBeVisible();
  await expect(route.getByText('Alternativa más económica para proteger el colchón.')).toBeVisible();
  await expect(route.getByText(/29 jul 2027/)).toBeVisible();
  await expect(route.getByText(/Revisa la ruta antes del/)).toBeVisible();
});
