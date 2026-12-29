import { expect, test } from '@playwright/test';
import { card, openApp, section, shelf } from './store';

test('finishing a series takes it to the series read and shows it', async ({ page }) => {
  const store = await openApp(page);
  await shelf(page, 'Leyendo').click();
  await card(page, 'Nube').click();
  await page.getByRole('button', { name: 'La he terminado' }).click();
  await expect(page.getByPlaceholder('Ej.: Monster')).toHaveValue('Nube');
  await expect(page.getByText('Ya está en')).toHaveCount(0);

  await page.getByLabel('Nota *').selectOption('8');
  await page.getByRole('button', { name: 'Guardar' }).first().click();
  await expect(page.getByRole('dialog', { name: 'Nube' })).toBeVisible();
  await expect(shelf(page, 'Leídas')).toContainText('3');
  await expect(shelf(page, 'Leyendo')).toContainText('1');
  await expect.poll(() => store.mark('r1').state).toBe('read');
  await page.keyboard.press('Escape');
  await expect(card(page, 'Faro')).toBeVisible();
});

test('a real duplicate is still announced', async ({ page }) => {
  await openApp(page);
  await section(page, 'Añadir').click();
  await page.getByPlaceholder('Ej.: Monster').fill('Orilla');
  await expect(page.getByText('Ya está en Leyendo o en Pendientes: Orilla')).toBeVisible();
});

test('the search says on which shelf each series is', async ({ page }) => {
  await openApp(page);
  await section(page, 'Buscar').click();
  const box = page.getByRole('textbox', { name: 'Buscar' });
  await expect(page.locator('.ds-found')).toHaveCount(0);
  await box.fill('faro');
  await expect(page.locator('.ds-found')).toHaveText(['Leídas 1']);
  await box.fill('nube');
  await expect(page.locator('.ds-found')).toHaveText(['Leyendo 1']);
  await box.fill('cometa');
  await expect(page.locator('.ds-found')).toHaveText(['Pendientes 1']);
});

test('a search without results goes to the form with the title', async ({ page }) => {
  await openApp(page);
  const title = page.getByPlaceholder('Ej.: Monster');
  const search = async (text: string) => {
    await section(page, 'Buscar').click();
    await page.getByRole('textbox', { name: 'Buscar' }).fill(text);
    await page.getByRole('button', { name: 'Añadir serie' }).click();
  };
  await search('Volcán');
  await expect(title).toHaveValue('Volcán');

  // What was being written is not lost without asking.
  await search('Isla');
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
  await section(page, 'Añadir').click();
  await expect(title).toHaveValue('Volcán');
  await search('Isla');
  await page.getByRole('dialog').getByRole('button', { name: 'Continuar' }).click();
  await expect(title).toHaveValue('Isla');
});

for (const [locale, menu] of [
  ['es-MX', 'Leídas'],
  ['en-GB', 'Read'],
  ['fr-FR', 'Leídas'],
]) {
  test.describe(locale, () => {
    test.use({ locale });
    test('a new device starts in the language of the browser', async ({ page }) => {
      await openApp(page);
      await expect(page.locator('.ds-shelves button').first()).toContainText(menu);
    });
  });
}
