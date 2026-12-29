import { expect, test } from '@playwright/test';
import { card, openApp, shelf } from './store';

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test('a rejected key is announced and leads to the sync settings', async ({ page }) => {
  const store = await openApp(page);
  const menu = page.getByRole('banner').getByRole('button', { name: /^Abrir menú/ });
  await expect(menu).toHaveAccessibleName('Abrir menú');
  store.failWith = 401;
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.getByText('La sincronización ha fallado.')).toBeVisible();
  await expect(menu).toHaveAccessibleName('Abrir menú · Revisar sincronización');
  await page.getByRole('button', { name: 'Revisar', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('GitHub no acepta la clave');

  // Once it works again there is nothing to look at.
  store.failWith = 0;
  await page.getByRole('dialog').getByRole('button', { name: 'Sincronizar ahora' }).click();
  await expect(page.locator('.ds-top__alert')).toHaveCount(0);
});

test('a notice leaves the × of the sheet free', async ({ page }) => {
  await openApp(page);
  await shelf(page, 'Leyendo').click();
  await card(page, 'Nube').click();
  const sheet = page.getByRole('dialog', { name: 'Nube' });
  await sheet.getByRole('button', { name: 'Al día' }).click();
  const notice = page.locator('.ds-notice');
  await expect(notice).toBeVisible();
  await page.waitForTimeout(600);
  const head = (await sheet.locator('.ds-head').boundingBox())!;
  const foot = (await sheet.locator('.ds-foot').boundingBox())!;
  const box = (await notice.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(head.y + head.height);
  expect(box.y + box.height).toBeLessThanOrEqual(foot.y);
  await sheet.getByRole('button', { name: 'Cerrar' }).click();
  await expect(sheet).toHaveCount(0);
});
