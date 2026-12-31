import { expect, test } from '@playwright/test';
import { card, openApp, shelf } from './store';

test('series that lack something are found and filled in one after another', async ({ page }) => {
  await openApp(page, (files) => {
    const catalog = JSON.parse(files.get('pending/catalog.json')!.toString());
    for (const item of catalog.items) item.cover = true;
    delete catalog.items[0].demography;
    delete catalog.items[1].demography;
    delete catalog.items[1].publisher;
    files.set('pending/catalog.json', Buffer.from(JSON.stringify(catalog)));
  });
  await shelf(page, 'Pendientes').click();
  await expect(card(page, 'Duna')).toBeVisible();
  await page.getByRole('button', { name: 'Abrir filtros' }).first().dispatchEvent('click');
  await page.getByRole('button', { name: /^Datos que faltan/ }).click();
  await expect(page.getByRole('radio', { name: 'Editorial (1)' })).toBeVisible();
  await expect(page.getByRole('radio', { name: /^Portada/ })).toHaveCount(0);
  await page.getByRole('radio', { name: 'Demografía (2)' }).click();
  await page.keyboard.press('Escape');
  await expect(card(page, 'Duna')).toHaveCount(0);
  await expect(card(page, 'Bosque')).toContainText('Sin demografía');
  await expect(card(page, 'Cometa')).toContainText('Faltan 2 datos');

  await card(page, 'Bosque').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Completar' }).click();
  const demography = page.locator('#field-demography');
  await expect(demography).toBeFocused();
  await demography.selectOption('Seinen');
  await dialog.getByRole('button', { name: 'Guardar' }).click();
  // The next one follows by itself.
  await expect(dialog.getByRole('heading', { name: 'Cometa' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Completar' }).first().click();
  await page.locator('#field-demography').selectOption('Josei');
  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByText('No falta nada')).toBeVisible();
});

test('without the filter, saving goes back to the series', async ({ page }) => {
  await openApp(page, (files) => {
    const collection = JSON.parse(files.get('collection.json')!.toString());
    collection.docs[0].manga.publisher = '';
    files.set('collection.json', Buffer.from(JSON.stringify(collection)));
  });
  await card(page, 'Faro').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Completar' }).click();
  await expect(page.locator('#field-publisher')).toBeFocused();
  await page.locator('#field-publisher').fill('Editorial Tres');
  await dialog.getByRole('button', { name: 'Guardar' }).click();
  await expect(dialog.getByRole('heading', { name: 'Faro' })).toBeVisible();
  await expect(dialog.getByText('Editorial Tres')).toBeVisible();
});
