const { test, expect } = require('@playwright/test');

test('el mes y el sector reordenan los destinos y muestran fuentes y datos pendientes', async ({ page }) => {
  await page.goto('/');
  const comparison = page.getByRole('region', { name: 'Compara Queensland y New South Wales' });
  await expect(comparison.getByRole('heading', { level: 3 })).toHaveCount(6);
  await expect(comparison.getByRole('heading', { name: /Melbourne|Darwin/ })).toHaveCount(0);

  await comparison.getByLabel('Añadir prioridad').selectOption('work');
  await comparison.getByRole('button', { name: 'Quitar Naturaleza' }).click();
  const sector = comparison.getByLabel('Sector de trabajo');
  await sector.selectOption('harvest');
  const first = comparison.getByRole('heading', { level: 3 }).first();
  await expect(first).toHaveText('1. Orange');
  const orange = comparison.getByRole('article').filter({ has: page.getByRole('heading', { name: '1. Orange' }) });
  await orange.getByText('Fuentes y datos pendientes de Orange').click();
  await expect(orange.getByRole('link', { name: /Bureau of Meteorology/ })).toBeVisible();
  await expect(orange.getByText('Disponibilidad real de alojamiento y vacantes de empleo.')).toBeVisible();

  await page.getByRole('combobox', { name: 'Mes de llegada' }).selectOption('7');
  await expect(first).toHaveText('1. Airlie Beach');
  await expect(comparison.getByText(/coincide con la temporada de caña/)).toBeVisible();
  await sector.selectOption('hospitality');
  await expect(first).toHaveText('1. Cairns');
  await expect(comparison.getByText(/señal indirecta para hostelería/).first()).toBeVisible();
});
