import { expect, type Page, test } from '@playwright/test';
import { card, openApp, openFromMenu, section, shelf } from './store';

test('the figures of the statistics lead to their series', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 900 });
  await openApp(page, (files) => {
    const collection = JSON.parse(files.get('collection.json')!.toString());
    collection.docs[1].manga.demography = '';
    collection.docs[1].manga.score = 4;
    files.set('collection.json', Buffer.from(JSON.stringify(collection)));
  });
  await openFromMenu(page, 'Estadísticas');
  const statistics = page.getByRole('dialog', { name: 'Estadísticas de Leídas' });
  // The one without a demography does not make another one.
  await expect(statistics.getByText('Sin especificar')).toHaveCount(0);
  await statistics.getByRole('button', { name: 'Nota 4: 1 serie' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  // Nor the menu it was opened from.
  await expect(page.locator('.ds-rail.is-open')).toHaveCount(0);
  await expect(card(page, 'Marea')).toBeVisible();
  await expect(card(page, 'Faro')).toHaveCount(0);
});

const top = async (page: Page) => (await page.locator('.ds-steps').boundingBox())!.y;

test('the sheet says the shelf, and its steps do not move', async ({ page }) => {
  await openApp(page, (files) => {
    const catalog = JSON.parse(files.get('pending/catalog.json')!.toString());
    catalog.items[1].title = 'Cometa que cruza muy despacio el cielo de una ciudad en la que nunca amanece';
    catalog.items[1].genres = ['Terror', 'Misterio', 'Drama', 'Romance', 'Comedia'];
    files.set('pending/catalog.json', Buffer.from(JSON.stringify(catalog)));
  });
  await shelf(page, 'Pendientes').click();
  await card(page, 'Bosque').click();
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('heading', { name: 'Pendientes' })).toBeVisible();
  await page.waitForTimeout(800);
  const before = await top(page);
  await sheet.getByRole('button', { name: 'Siguiente' }).click();
  await expect(sheet.getByText('Terror, Misterio, Drama, Romance, Comedia')).toBeVisible();
  expect(await top(page)).toBeCloseTo(before, 0);
});

for (const [width, height] of [
  [1280, 720],
  [1440, 900],
  [768, 1024],
]) {
  test(`"Add" fits over the floating bar at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openApp(page);
    await section(page, 'Añadir').click();
    for (const name of ['Leídas', 'Pendientes']) {
      await page.locator('.ds-view--add').getByRole('radio', { name }).click();
      await expect
        .poll(async () => {
          const form = (await page.locator('.ds-form__grid').boundingBox())!;
          const bar = (await page.locator('.ds-nav').boundingBox())!;
          return form.y + form.height <= bar.y;
        })
        .toBe(true);
    }
  });
}

for (const [width, height] of [
  [1280, 720],
  [1440, 900],
]) {
  test(`many genres stay in their box at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openApp(page);
    await section(page, 'Añadir').click();
    await page.locator('.ds-view--add').getByRole('radio', { name: 'Pendientes' }).click();
    const genres = page.getByRole('combobox', { name: 'Géneros' });
    const names = ['Romance', 'Comedia', 'Sobrenatural', 'Acción', 'Recuentos de la vida', 'Drama', 'Escolar'];
    for (const name of names) {
      await genres.fill(name);
      await genres.press('Enter');
    }
    await expect(page.locator('.ds-f--genres .ds-name')).toHaveCount(names.length);
    await page.getByPlaceholder('Ej.: Monster').focus();
    const spills = () =>
      page.locator('.ds-form__grid .ds-f').evaluateAll((cells) =>
        cells
          .filter((cell) => {
            const end = cell.getBoundingClientRect().bottom;
            return [...cell.querySelectorAll('input, select, .ds-name')].some(
              (part) => part.getBoundingClientRect().bottom > end + 1
            );
          })
          .map((cell) => cell.className)
      );
    await expect.poll(spills).toEqual([]);
    await page.screenshot({ path: test.info().outputPath('genres.png') });
  });
}

test('what can be pressed in a sheet does not look like what only informs', async ({ page }) => {
  await openApp(page);
  await shelf(page, 'Leyendo').click();
  await page.locator('.series-card').first().click();
  const sheet = page.getByRole('dialog');
  const fill = (selector: string) =>
    sheet
      .locator(selector)
      .first()
      .evaluate((element) => getComputedStyle(element).backgroundColor);
  await expect(sheet.locator('.ds-acts .ds-act').first()).toBeVisible();
  expect(await fill('.ds-cells > *')).toBe('rgba(0, 0, 0, 0)');
  expect(await fill('.ds-acts .ds-act')).toBe('rgb(255, 252, 239)');
});
