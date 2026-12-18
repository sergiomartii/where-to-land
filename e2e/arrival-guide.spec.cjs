const { test, expect } = require('@playwright/test');

test('la guía de llegada muestra trámites, planes móviles y cursos por estado en móvil', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const cards = page.getByRole('group', { name: 'Herramientas de planificación' });
  await cards.getByRole('link', { name: /Guía de llegada/ }).click();
  await expect(page).toHaveURL(/#llegada$/);
  const guide = page.getByRole('region', { name: 'Guía de llegada a Australia' });
  const openTopic = title => guide.locator('summary').getByText(title, { exact: true }).click();
  await expect(guide.getByText('¿En qué momento estás?', { exact: true })).toHaveCount(0);
  await expect(guide.locator('details[open]')).toHaveCount(0);
  await expect(guide.getByRole('link', { name: 'Consultar VEVO' })).toBeHidden();
  await openTopic('Trámites y derecho a trabajar');
  await expect(guide.getByRole('link', { name: 'Consultar VEVO' })).toHaveAttribute('href', /immi\.homeaffairs/);
  await expect(guide.getByRole('link', { name: 'Solicitar el TFN' })).toHaveAttribute('href', /ato\.gov\.au/);
  await openTopic('Línea móvil y cobertura');
  await expect(guide.getByRole('link', { name: 'Consultar VEVO' })).toBeHidden();
  await expect(guide.getByRole('link', { name: 'Mapa de cobertura' })).toHaveCount(6);
  await expect(guide.getByText('22 AUD / 28 días', { exact: true })).toBeVisible();

  await openTopic('Banco y cuenta para la nómina');
  const banking = guide.getByRole('region', { name: 'Abre una cuenta bancaria para la nómina' });
  await expect(banking.getByText('pasaporte original', { exact: true })).toBeVisible();
  await expect(banking.getByRole('link', { name: /solicitar NAB Classic Banking/ })).toHaveAttribute('href', 'https://www.nab.com.au/personal/banking-in-australia');
  await expect(banking.getByText(/Cuota habitual de 5 AUD al mes/)).toBeVisible();

  const hostel = banking.getByRole('complementary', { name: '¿Estás viviendo en un hostal?' });
  await expect(hostel.getByText('residencia fiscal', { exact: true })).toBeVisible();
  await expect(hostel.getByText(/Can I use it as my temporary residential address/)).toBeVisible();
  await expect(hostel.getByRole('link', { name: 'Dirección temporal · Westpac' })).toHaveAttribute('href', /westpac\.com\.au/);

  await openTopic('Superannuation y primer trabajo');
  const superGuide = guide.getByRole('region', { name: 'Superannuation y datos para tu primer trabajo' });
  await expect(superGuide.getByText(/aportación mínima general es el 12 %/)).toBeVisible();
  await expect(superGuide.getByText(/el USI del producto de super y tu número de afiliación/)).toBeVisible();
  await expect(superGuide.getByRole('link', { name: /Formulario de elección/ })).toHaveAttribute('href', /ato\.gov\.au/);
  await expect(banking).toBeHidden();

  await openTopic('Cursos y número de estudiante USI');
  const usi = guide.getByRole('complementary', { name: 'USI · Tu número de estudiante' });
  await expect(usi.getByText(/Después de entrar en Australia/)).toBeVisible();
  await expect(usi.getByRole('link', { name: 'Crear mi USI gratis' })).toHaveAttribute('href', 'https://www.usi.gov.au/students/create-your-usi');
  await expect(usi.getByRole('link', { name: 'Recuperar mi USI' })).toBeVisible();

  const state = guide.getByLabel('Estado donde vas a trabajar');
  const queensland = guide.getByRole('group', { name: 'Cursos en Queensland' });
  await expect(queensland.getByRole('link', { name: /Blue Dog Training/ })).toHaveAttribute('href', /bluedogtraining/);
  await state.selectOption('New South Wales');
  const nsw = guide.getByRole('group', { name: 'Cursos en New South Wales' });
  await expect(nsw.getByRole('heading', { name: /RCG/ })).toBeVisible();
  await expect(nsw.getByText('139 AUD', { exact: true })).toBeVisible();
  await expect(nsw.getByRole('link', { name: /Short Courses Australia/ })).toHaveAttribute('href', /shortcoursesau/);
  await state.selectOption('Victoria');
  const victoria = guide.getByRole('group', { name: 'Cursos en Victoria' });
  await expect(victoria.getByText('Gratis', { exact: true })).toBeVisible();
  await expect(victoria.getByRole('link', { name: /Portal oficial RSG/ })).toHaveAttribute('href', 'https://rsgonline.vic.gov.au/');
  await openTopic('Certificados si cambias de estado');
  const interstate = guide.getByRole('region', { name: '¿Qué certificados sirven si cambias de estado?' });
  await expect(interstate.getByRole('heading', { name: 'White Card · Válida en toda Australia' })).toBeVisible();
  await expect(interstate.getByRole('link', { name: 'Curso puente de NSW' })).toHaveAttribute('href', 'https://www.nsw.gov.au/business-and-economy/liquor-and-gaming/training/rsa-bridging');
  await expect(interstate.getByRole('link', { name: 'Módulos de Victoria' })).toBeVisible();
  await expect(guide.locator('details[open]')).toHaveCount(1);
  await openTopic('Certificados si cambias de estado');
  await expect(guide.locator('details[open]')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
