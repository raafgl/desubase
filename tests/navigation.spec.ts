import { expect, test } from '@playwright/test';
import { card, openApp, section, shelf } from './store';

test('the shelf of the series being read says how many have new chapters', async ({ page }) => {
  await openApp(page);
  await expect(shelf(page, 'Leyendo')).toContainText('1 con capítulos nuevos');
  await shelf(page, 'Leyendo').click();
  await card(page, 'Nube').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Al día' }).click();
  await expect(shelf(page, 'Leyendo')).not.toContainText('nuevos');
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(shelf(page, 'Leyendo')).toContainText('1 con capítulos nuevos');
});

test('the last chapter read can be written', async ({ page }) => {
  const store = await openApp(page);
  await shelf(page, 'Leyendo').click();
  await card(page, 'Nube').click();
  const sheet = page.getByRole('dialog', { name: 'Nube' });
  const chapter = sheet.getByRole('textbox', { name: 'Has leído hasta' });
  await expect(chapter).toHaveValue('10');
  await sheet.getByRole('button', { name: 'Un capítulo más' }).click();
  await expect(chapter).toHaveValue('11');
  await expect(sheet.locator('.ds-badge')).toHaveText('1 nuevo');
  await chapter.fill('7,5');
  await chapter.press('ArrowRight');
  await chapter.press('Enter');
  await expect(chapter).toHaveValue('7.5');
  await expect.poll(() => store.mark('r1').chapter).toBe('7.5');
  await chapter.fill('');
  await chapter.press('Enter');
  await expect(chapter).toHaveValue('7.5');
});

test('dropping a series goes on to the next one and can be undone', async ({ page }) => {
  const store = await openApp(page);
  await shelf(page, 'Pendientes').click();
  await card(page, 'Bosque').click();
  const drop = page.getByRole('dialog').getByRole('button', { name: 'Descartar' });
  await drop.click();
  await expect(page.getByRole('dialog', { name: 'Cometa' })).toBeVisible();
  await expect(shelf(page, 'Pendientes')).toContainText('2');
  await page.getByRole('button', { name: 'Deshacer' }).click();
  await expect(page.getByRole('dialog', { name: 'Bosque' })).toBeVisible();
  await expect(shelf(page, 'Pendientes')).toContainText('3');
  await expect.poll(() => store.mark('p1')?.state).toBe('pending');

  for (const next of ['Cometa', 'Duna']) {
    await drop.click();
    await expect(page.getByRole('dialog', { name: next })).toBeVisible();
  }
  await drop.click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await section(page, 'Buscar').click();
  await page.getByRole('textbox', { name: 'Buscar' }).fill('cometa');
  await expect(page.locator('.ds-found')).toHaveText(['Descartadas 1']);
  await card(page, 'Cometa').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Recuperar' }).click();
  await expect(page.locator('.ds-found')).toHaveText(['Pendientes 1']);
});

test('a reload goes back to the same place, and another day only to the shelf and its order', async ({ page }) => {
  await openApp(page);
  await shelf(page, 'Pendientes').click();
  await page.reload();
  await expect(shelf(page, 'Pendientes')).toHaveAttribute('aria-checked', 'true');
  await expect(card(page, 'Duna')).toBeVisible();

  await section(page, 'Buscar').click();
  await page.getByRole('textbox', { name: 'Buscar' }).fill('duna');
  await page.reload();
  await expect(page.getByRole('textbox', { name: 'Buscar' })).toHaveValue('duna');
  await expect(card(page, 'Duna')).toBeVisible();

  const later = await page.context().newPage();
  await later.goto('/');
  await expect(shelf(later, 'Pendientes')).toHaveAttribute('aria-checked', 'true');
});

test('a series added by mistake can be deleted, on every device', async ({ page }) => {
  const store = await openApp(page);
  await section(page, 'Añadir').click();
  await page.locator('.ds-view--add').getByRole('radio', { name: 'Pendientes' }).click();
  await page.getByPlaceholder('Ej.: Monster').fill('Error');
  await page.getByPlaceholder('Ej.: Naoki Urasawa').fill('Nadie');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: 'Guardar' }).first().click();
  await expect(shelf(page, 'Pendientes')).toContainText('4');

  // The ones of the lists only can be dropped.
  await card(page, 'Duna').click();
  await expect(page.getByRole('dialog', { name: 'Duna' }).getByRole('button', { name: 'Descartar' })).toBeVisible();
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Eliminar' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await card(page, 'Error').click();
  await page.getByRole('dialog', { name: 'Error' }).getByRole('button', { name: 'Eliminar' }).click();
  await page.getByRole('dialog', { name: 'Eliminar serie' }).getByRole('button', { name: 'Eliminar' }).click();
  await expect(shelf(page, 'Pendientes')).toContainText('3');
  await expect
    .poll(() => JSON.parse(store.files.get('pending/own.json')?.toString() ?? '{"docs":[]}').docs[0]?.deleted)
    .toBe(true);
});

/** Enough series for several pages. */
const many = (files: Map<string, Buffer>) => {
  const { items } = JSON.parse(files.get('pending/catalog.json')!.toString());
  const more = Array.from({ length: 130 }, (_, i) => ({
    ...items[0],
    id: `q${i}`,
    title: `${String.fromCharCode(65 + (i % 26))} serie ${i}`,
    url: `https://example.com/q${i}`,
  }));
  files.set('pending/catalog.json', Buffer.from(JSON.stringify({ items: [...items, ...more] })));
};

test('the header and the shelves stay at the top, and a reload keeps the scroll', async ({ page }) => {
  await openApp(page, many);
  await shelf(page, 'Pendientes').click();
  await expect(card(page, 'A serie 0')).toBeVisible();
  await page.waitForTimeout(500);
  await page.mouse.move(700, 500);
  await page.mouse.wheel(0, 1500);
  await page.waitForTimeout(1500);
  expect((await page.locator('.ds-top').boundingBox())!.y).toBe(0);
  expect((await page.locator('.ds-shelves').boundingBox())!.y).toBe(72);
  const scroll = await page.evaluate(() => window.scrollY);
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeCloseTo(scroll, -1);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('the index goes to any letter or page', async ({ page }) => {
    await openApp(page, many);
    await shelf(page, 'Pendientes').click();
    const index = page.getByRole('button', { name: 'Ir a', exact: true });
    await index.click();
    await page.getByRole('dialog').getByLabel('Título').selectOption({ label: 'T (5)' });
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(card(page, 'T serie 19')).toBeInViewport();
    // Right under what stays at the top, not behind it.
    const shelves = (await page.locator('.ds-shelves').boundingBox())!;
    const group = page.locator('section', { has: card(page, 'T serie 19') });
    await expect.poll(async () => (await group.boundingBox())!.y).toBeCloseTo(shelves.y + shelves.height - 1, -1);
    await expect(page.getByText('Página 3 de 3')).toBeAttached();
    await index.click();
    await page.getByRole('dialog').getByLabel('Página').selectOption('1');
    await expect(card(page, 'A serie 0')).toBeInViewport();
  });
});
