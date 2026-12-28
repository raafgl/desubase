import { expect, type Page, test } from '@playwright/test';
import { openApp, section } from './store';

const series = {
  title: 'La cometa roja',
  titleEn: 'The Red Kite',
  authors: 'Ana Prado',
  volumes: 6,
  year: 2019,
  status: 'finished',
  demography: 'Seinen',
  publisher: 'Editorial Tres',
};
const link = (page: Page) => page.getByLabel('Rellenar con un enlace');
const pick = (page: Page, name: string) => page.locator('.ds-view--add').getByRole('radio', { name }).click();

test('a post on X fills in a reading with what it says', async ({ page }) => {
  const store = await openApp(page);
  store.found = {
    series,
    reading: { title: 'Red Kite', year: 2024, notes: 'Una lectura redonda.\n\nVolveré a ella.' },
  };
  await section(page, 'Añadir').click();
  await expect(link(page)).toHaveAttribute('placeholder', 'Tu publicación en X');
  await link(page).fill('https://x.com/someone/status/1234567890123456789');
  await link(page).press('Enter');
  await expect(page.getByPlaceholder('Ej.: Monster')).toHaveValue('Red Kite', { timeout: 10_000 });
  await expect(page.locator('textarea')).toHaveValue('Una lectura redonda.\n\nVolveré a ella.');
  await expect(page.getByLabel('Año de lectura')).toHaveValue('2024');
  expect(store.asked).toEqual(['https://x.com/someone/status/1234567890123456789']);
});

test('each shelf says which links to paste, and takes them all', async ({ page }) => {
  const store = await openApp(page);
  store.found = { series };
  await section(page, 'Añadir').click();
  await pick(page, 'Leyendo');
  await expect(link(page)).toHaveAttribute('placeholder', 'MANGA Plus o MangaDex');
  await link(page).fill('https://example.com/titles/1');
  await link(page).press('Enter');
  await expect(page.getByText('Pega el enlace de una serie')).toBeVisible();

  await pick(page, 'Pendientes');
  await expect(link(page)).toHaveAttribute('placeholder', /Weeb Central/);
  const links = [
    'https://mangaplus.shueisha.co.jp/titles/100056',
    'https://weebcentral.com/series/01J76XY7E9FNDZ1DBBM6PBJPFK/One-Piece',
  ];
  for (const url of links) {
    await page.getByPlaceholder('Ej.: Monster').fill('');
    await link(page).fill(url);
    await link(page).press('Enter');
    await expect.poll(() => store.asked.at(-1)).toBe(url);
    await expect(link(page)).toBeEditable({ timeout: 10_000 });
    await expect(page.getByPlaceholder('Ej.: Monster')).toHaveValue('La cometa roja', { timeout: 10_000 });
  }

  store.found = { error: 'missing' };
  await link(page).fill('https://mangaplus.shueisha.co.jp/titles/999999');
  await link(page).press('Enter');
  await expect(page.getByText('No se ha encontrado ninguna serie')).toBeVisible({ timeout: 10_000 });
});
