import { readFile } from 'node:fs/promises';
import { expect, type Page, test } from '@playwright/test';
import { card, closeMenu, openApp, openFromMenu, section, shelf, type Store } from './store';

test.use({ viewport: { width: 900, height: 900 } });

const withAuthors = (files: Store['files'], ...authors: string[]) => {
  const collection = JSON.parse(files.get('collection.json')!.toString());
  const [first] = collection.docs;
  collection.docs = authors.map((names, i) => ({
    ...first,
    id: `m${i}`,
    manga: { ...first.manga, id: `m${i}`, title: `Serie ${i}`, authors: names },
  }));
  files.set('collection.json', Buffer.from(JSON.stringify(collection)));
};

test('each author gets one name, and the ones left out stay', async ({ page }) => {
  const store = await openApp(page, (files) => {
    withAuthors(files, 'Mori Yuki', 'Yuki Tanabe', 'Yuki Hara', 'Sora Mori', 'Hiroya Oku', 'Oku', 'Endo Sora');
    const catalog = JSON.parse(files.get('pending/catalog.json')!.toString());
    catalog.items[0].authors = 'Yuuki Mori';
    catalog.items[1].authors = 'Sora Endo';
    files.set('pending/catalog.json', Buffer.from(JSON.stringify(catalog)));
  });
  // The same author is found with either spelling, on every shelf.
  await shelf(page, 'Pendientes').click();
  await expect(card(page, 'Bosque')).toContainText('Yuki Mori');

  await openFromMenu(page, 'Mantenimiento');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('checkbox')).toHaveCount(2);
  await expect(dialog).not.toContainText('Oku');
  await dialog.getByRole('checkbox', { name: /Endo Sora/ }).click();
  await dialog.getByRole('button', { name: /Unificar autores en 1 / }).click();
  await expect(page.getByText('Autores corregidos: 1')).toBeVisible();
  await expect(dialog.getByRole('checkbox')).toHaveCount(0);
  await expect
    .poll(() => {
      const { docs } = JSON.parse(store.files.get('collection.json')!.toString());
      return docs.map((doc: { manga: { authors: string } }) => doc.manga.authors).join(' | ');
    })
    .toBe('Yuki Mori | Yuki Tanabe | Yuki Hara | Sora Mori | Hiroya Oku | Oku | Endo Sora');
});

for (const format of ['Excel', 'CSV']) {
  test(`${format} keeps every fact there and back`, async ({ page }) => {
    const notes = 'Con "comillas"; comas, <signos> & una\nsegunda línea';
    await openApp(page, (files) => {
      const collection = JSON.parse(files.get('collection.json')!.toString());
      Object.assign(collection.docs[0].manga, { notes, volumes: 27, title: 'Ñandú, 1' });
      files.set('collection.json', Buffer.from(JSON.stringify(collection)));
    });
    await openFromMenu(page, 'Exportar');
    const download = page.waitForEvent('download');
    await page.locator('.ds-row', { hasText: format }).first().click();
    const file = await download;
    const buffer = await readFile(await file.path());
    await closeMenu(page);

    // Without its id it is only the title and the authors that say which one it is.
    const other = await (
      await page
        .context()
        .browser()!
        .newContext({ locale: 'es-ES', viewport: { width: 900, height: 900 } })
    ).newPage();
    await other.goto('http://localhost:4173');
    await openFromMenu(other, 'Importar');
    await other
      .locator('input[type=file]')
      .setInputFiles({ name: file.suggestedFilename(), mimeType: 'application/octet-stream', buffer });
    await other.getByRole('dialog').getByRole('button', { name: 'Importar' }).click();
    await closeMenu(other);
    await card(other, 'Ñandú, 1').click();
    const sheet = other.getByRole('dialog');
    await expect(sheet).toContainText('27');
    await expect(sheet).toContainText('Ana Prado');
    expect(await sheet.locator('.ds-detail__notes').textContent()).toContain(notes);
    await other.context().close();
  });
}

const openWith = async (page: Page, query: string) => {
  const store = await openApp(page);
  store.found = {
    series: { title: 'La cometa roja', authors: 'Ana Prado', volumes: 6, year: 2019, status: 'ongoing' },
  };
  await page.goto(`/?${query}`);
  return store;
};

test('a link shared from another app is looked up for the shelf it is for', async ({ page }) => {
  const url = 'https://mangaplus.shueisha.co.jp/titles/100056';
  const store = await openWith(page, new URLSearchParams({ title: 'MANGA Plus', text: `Lee esto: ${url}` }).toString());
  await expect(page.locator('.ds-view--add').getByRole('radio', { name: 'Leyendo' })).toBeChecked();
  await expect(page.getByPlaceholder('Ej.: Monster')).toHaveValue('La cometa roja', { timeout: 10_000 });
  expect(store.asked).toEqual([url]);
  expect(new URL(page.url()).search).toBe('');
});

test('a shared link waits while there is another series in the form', async ({ page }) => {
  const store = await openApp(page);
  await section(page, 'Añadir').click();
  await page.getByPlaceholder('Ej.: Monster').fill('A medias');
  await page.waitForTimeout(700);
  await page.goto(`/?text=${encodeURIComponent('https://anilist.co/manga/30013')}`);
  await expect(page.getByLabel('Rellenar con un enlace')).toHaveValue('https://anilist.co/manga/30013');
  await expect(page.getByPlaceholder('Ej.: Monster')).toHaveValue('A medias');
  await page.waitForTimeout(500);
  expect(store.asked).toEqual([]);
});

test('a key about to expire is announced, and can be changed', async ({ page }) => {
  await openApp(page);
  await openFromMenu(page, 'Sincronización');
  const dialog = page.getByRole('dialog');
  const soon = new Date(Date.now() + 5 * 86_400_000).toLocaleDateString('sv');
  await dialog.getByLabel(/La clave caduca el/).fill(soon);
  await expect(dialog).toContainText('Quedan 5 días');
  await page.reload();
  await expect(page.getByText('La clave de GitHub caduca en 5 días.')).toBeVisible();
  await page.getByRole('button', { name: 'Revisar', exact: true }).click();
  await dialog.getByRole('button', { name: /Cambiar la clave/ }).click();
  await dialog.getByLabel('Clave de acceso').fill('another');
  await dialog.getByRole('button', { name: 'Conectar', exact: true }).click();
  await expect(dialog).toContainText('Quedan 365 días');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('desubase-github')!));
  expect(saved).toMatchObject({ owner: 'someone', repo: 'data', token: 'another' });
});

test('nothing is asked to other sites, typefaces included', async ({ page }) => {
  const hosts = new Set<string>();
  page.on('request', (request) => hosts.add(new URL(request.url()).host));
  await openApp(page);
  for (const font of ['700 16px "Space Grotesk"', '400 16px "Space Mono"']) {
    expect(await page.evaluate(async (name) => (await document.fonts.load(name)).length, font)).toBeGreaterThan(0);
  }
  hosts.delete('');
  expect([...hosts].sort()).toEqual(['api.github.com', 'localhost:4173']);
});
