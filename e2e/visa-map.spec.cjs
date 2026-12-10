const { test, expect } = require('@playwright/test');

test('el mapa nacional cambia de zonas por visado, sector y fecha', async ({ page }) => {
  await page.goto('/');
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
  await expect(orange).not.toHaveClass(/map-match/);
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
  await page.goto('/');
  await page.getByLabel('Mes de llegada').selectOption('7');
  const section = page.getByRole('region', { name: 'Compara Queensland y New South Wales' });
  const add = section.getByLabel('Añadir prioridad');
  await add.selectOption('social');
  await add.selectOption('city');
  await section.getByRole('button', { name: 'Quitar Naturaleza' }).click();
  const first = section.getByRole('heading', { level: 3 }).first();
  await expect(first).toHaveText('1. Airlie Beach');
  await section.getByRole('button', { name: 'Subir Vida urbana' }).click();
  await expect(first).toHaveText('1. Cairns');

  await add.selectOption('extension');
  await section.getByRole('button', { name: 'Subir Trabajar para la extensión' }).click();
  await section.getByLabel('¿Qué visado tienes?').selectOption('462');
  await section.getByLabel('Sector para la extensión').selectOption('hospitality');
  await expect(section.getByText(/El código de referencia 4870 figura para turismo y hostelería con la subclase 462/)).toBeVisible();
});
