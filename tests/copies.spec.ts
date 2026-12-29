import { readFile } from 'node:fs/promises';
import { strFromU8, unzipSync } from 'fflate';
import { expect, type Page, test } from '@playwright/test';
import { card, closeMenu, openApp, openFromMenu, shelf } from './store';

// The menu opens the same everywhere; here it has a button of its own.
test.use({ viewport: { width: 900, height: 900 } });

const drop = async (page: Page, title: string) => {
  await shelf(page, 'Pendientes').click();
  await card(page, title).click();
  // The last one of the list, so the sheet closes.
  await page.getByRole('button', { name: 'Descartar', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
};

async function exportCopy(page: Page) {
  await openFromMenu(page, 'Exportar');
  const download = page.waitForEvent('download');
  await page.locator('.ds-row', { hasText: 'JSON' }).click();
  const path = await (await download).path();
  await closeMenu(page);
  return path;
}

test('the JSON copy brings the three shelves back on an empty device', async ({ page, browser }) => {
  await openApp(page);
  await drop(page, 'Duna');
  const path = await exportCopy(page);
  const copy = JSON.parse(await readFile(path, 'utf8'));
  expect(copy.mangas).toHaveLength(2);
  expect(copy.reading).toHaveLength(2);
  expect(copy.marks).toContainEqual(expect.objectContaining({ id: 'p3', state: 'dropped' }));

  const other = await (await browser.newContext({ locale: 'es-ES', viewport: { width: 900, height: 900 } })).newPage();
  await other.goto('http://localhost:4173');
  await openFromMenu(other, 'Importar');
  await other.locator('input[type=file]').setInputFiles({
    name: 'copia.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(copy)),
  });
  await other.getByRole('dialog').getByRole('button', { name: 'Importar' }).click();
  await closeMenu(other);
  await expect(shelf(other, 'Leídas')).toContainText('2');
  await expect(shelf(other, 'Leyendo')).toContainText('2');
  await expect(shelf(other, 'Pendientes')).toContainText('2');
  await shelf(other, 'Leyendo').click();
  await expect(card(other, 'Nube')).toContainText('2 nuevos');
  await other.context().close();
});

test('Excel and CSV have the three shelves, and only bring back the series read', async ({ page }) => {
  await openApp(page);
  await drop(page, 'Duna');
  await openFromMenu(page, 'Exportar');
  const download = page.waitForEvent('download');
  await page.locator('.ds-row', { hasText: 'CSV' }).click();
  const csv = await readFile(await (await download).path(), 'utf8');
  const shelves = csv.split('\r\n').map((line) => line.split(',').slice(0, 2).join(' '));
  expect(shelves[0]).toContain('Estantería');
  expect(shelves.slice(1).sort()).toEqual(
    [
      'Leyendo Nube',
      'Leyendo Orilla',
      'Leídas Faro',
      'Leídas Marea',
      'Pendientes Bosque',
      'Pendientes Cometa',
      'Descartadas Duna',
    ].sort()
  );
  await closeMenu(page);

  await openFromMenu(page, 'Exportar');
  const second = page.waitForEvent('download');
  await page.locator('.ds-row', { hasText: 'Excel' }).click();
  const files = unzipSync(await readFile(await (await second).path()));
  const book = strFromU8(files['xl/workbook.xml']);
  expect([...book.matchAll(/sheet name="(.*?)"/g)].map(([, name]) => name)).toEqual([
    'Leídas',
    'Leyendo',
    'Pendientes',
    'Descartadas',
  ]);
  expect(strFromU8(files['xl/worksheets/sheet2.xml'])).toContain('Nube');
  await closeMenu(page);

  await openFromMenu(page, 'Importar');
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'todo.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await expect(page.getByRole('dialog')).toContainText('2 series');
});

test('a list of series, as older files are, can still be imported', async ({ page }) => {
  await openApp(page);
  await openFromMenu(page, 'Importar');
  await page.locator('input[type=file]').setInputFiles({
    name: 'antigua.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify([{ title: 'Risco', authors: 'Noa Rey', volumes: 1, score: 6 }])),
  });
  await page.getByRole('dialog').getByRole('button', { name: 'Importar' }).click();
  await expect(shelf(page, 'Leídas')).toContainText('3');
  await expect(shelf(page, 'Pendientes')).toContainText('3');
});

test('restoring a backup brings back the three shelves, on every device', async ({ page }) => {
  const store = await openApp(page);
  await openFromMenu(page, 'Copias de seguridad');
  await page.locator('.ds-row', { hasText: 'Guardar una copia ahora' }).click();
  await expect(page.getByText('Copia guardada.')).toBeVisible();
  await page.keyboard.press('Escape');
  await closeMenu(page);

  await drop(page, 'Duna');
  await expect(shelf(page, 'Pendientes')).toContainText('2');
  await expect.poll(() => store.mark('p3')?.state).toBe('dropped');

  await openFromMenu(page, 'Copias de seguridad');
  await page.locator('.ds-row', { hasText: 'Manual' }).first().click();
  await expect(page.getByText('Las tres estanterías volverán')).toBeVisible();
  await page.getByRole('button', { name: 'Restaurar', exact: true }).click();
  await expect(shelf(page, 'Pendientes')).toContainText('3');
  await expect(shelf(page, 'Leyendo')).toContainText('2');
  await expect.poll(() => store.mark('p3').state).toBe('pending');
});

test('a backup from before only touches the series read', async ({ page }) => {
  await openApp(page);
  await drop(page, 'Duna');
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('MangaDatabase');
        request.onsuccess = () => {
          const write = request.result.transaction(['mangas', 'backups'], 'readwrite');
          write.objectStore('mangas').getAll().onsuccess = (event) => {
            const [first] = (event.target as IDBRequest).result;
            write.objectStore('backups').put({
              fileName: 'old.json',
              createdAt: '2026-01-01T00:00:00.000Z',
              itemCount: 1,
              sizeBytes: 1,
              data: JSON.stringify([first]),
            });
          };
          write.oncomplete = () => resolve();
          write.onerror = () => reject(write.error);
        };
      })
  );
  await page.reload();
  await openFromMenu(page, 'Copias de seguridad');
  await page.locator('.ds-row', { hasText: '2026' }).last().click();
  await expect(page.getByText('Leídas volverá a como estaba')).toBeVisible();
  await page.getByRole('button', { name: 'Restaurar', exact: true }).click();
  await expect(shelf(page, 'Leídas')).toContainText('1');
  await expect(shelf(page, 'Pendientes')).toContainText('2');
});

test('deleting the series read says so and leaves the other shelves', async ({ page }) => {
  await openApp(page);
  await openFromMenu(page, 'Eliminar leídas');
  const dialog = page.getByRole('dialog', { name: 'Eliminar leídas' });
  await expect(dialog).toContainText('Leyendo y Pendientes se conservan');
  await expect(dialog).toContainText('2 series');
  await dialog.getByRole('button', { name: 'Eliminar leídas' }).click();
  await expect(shelf(page, 'Leídas')).toContainText('0');
  await expect(shelf(page, 'Leyendo')).toContainText('2');
  await expect(shelf(page, 'Pendientes')).toContainText('3');
});

test('a copy without all its covers says so', async ({ page }) => {
  await openApp(page, (files) => {
    const collection = JSON.parse(files.get('collection.json')!.toString());
    collection.docs[0].manga.coverImage = `cover:${'a'.repeat(40)}`;
    files.set('collection.json', Buffer.from(JSON.stringify(collection)));
  });
  await exportCopy(page);
  await expect(page.getByText('Exportado, pero faltan portadas por llegar a este dispositivo: 1')).toBeVisible();
});
