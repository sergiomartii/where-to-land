const { test, expect } = require('@playwright/test');

test('la aplicación abre y muestra su nombre', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Where to Land' })).toBeVisible();
  await expect(page).toHaveTitle('Where to Land');
  const mark = page.getByRole('link', { name: 'Where to Land' }).locator('img');
  await expect(mark).toBeVisible();
  await expect.poll(() => mark.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
});

test('el mes de llegada y el presupuesto se aplican al mismo comparador', async ({ page }) => {
  await page.goto('/#destinos');
  const comparison = page.getByRole('region', { name: 'Compara destinos y ciudades' });
  const cairns = comparison.getByRole('article').filter({ has: page.getByRole('heading', { name: /Cairns/ }) });

  await comparison.getByText('Presupuesto y otros datos opcionales', { exact: true }).click();
  const budget = comparison.getByRole('spinbutton', { name: 'Presupuesto total del grupo (AUD)' });
  await budget.fill('2000');
  await comparison.getByRole('spinbutton', { name: 'Coste de cuatro semanas en Cairns (AUD)' }).fill('1600');
  await cairns.getByRole('button', { name: 'Detalles de Cairns' }).press('Enter');
  await cairns.getByText('Fuentes y datos pendientes de Cairns').click();
  await expect(cairns.getByText(/400 AUD/)).toBeVisible();
  await expect(cairns.getByText(/404.8 mm de lluvia/)).toBeVisible();

  await comparison.getByRole('combobox', { name: 'Mes de llegada' }).selectOption('7');
  await expect(cairns.getByText(/33.2 mm de lluvia/)).toBeVisible();
  await expect(cairns.getByText(/400 AUD/)).toBeVisible();
  await expect(budget).toHaveValue('2000');
  await expect(page.getByRole('heading', { name: 'Primer destino', exact: true })).toHaveCount(0);
});

test('la portada abre solo el apartado elegido y conserva el perfil al volver', async ({ page }) => {
  await page.goto('/');
  const cards = page.getByRole('group', { name: 'Herramientas de planificación' });
  const comparison = page.getByRole('region', { name: 'Compara destinos y ciudades' });
  const budget = page.getByRole('region', { name: 'Presupuesto y movilidad por zona' });
  const map = page.getByRole('region', { name: 'Mapa de trabajo elegible en Australia' });
  const route = page.getByRole('region', { name: 'Tu ruta por etapas' });
  await expect(cards.getByRole('link')).toHaveCount(4);
  await expect(route).toBeHidden();
  await expect(comparison).toBeHidden();
  await expect(budget).toBeHidden();
  await expect(map).toBeHidden();

  await cards.getByRole('link', { name: /Compara destinos/ }).click();
  const month = comparison.getByLabel('Mes de llegada');
  await month.selectOption('9');
  await expect(cards).toBeHidden();
  await expect(budget).toBeHidden();

  await page.getByRole('link', { name: 'Where to Land', exact: true }).click();
  await cards.getByRole('link', { name: /Haz números/ }).click();
  await expect(budget).toBeVisible();
  await expect(comparison).toBeHidden();
  await expect(map).toBeHidden();

  await page.goBack();
  await expect(cards).toBeVisible();
  await cards.getByRole('link', { name: /Explora el mapa/ }).click();
  await expect(map).toBeVisible();
  await expect(budget).toBeHidden();
  await page.getByRole('link', { name: 'Destinos', exact: true }).click();
  await expect(month).toHaveValue('9');
  await expect(route).toBeHidden();
  await expect(map).toBeHidden();
});
