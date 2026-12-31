import { expect, test } from '@playwright/test';

// The 3D logo is what is looked at here, so it needs WebGL, drawn without a graphics card.
test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
});

test('the 3D logo stays the same size when the address bar hides', async ({ page }) => {
  test.slow();
  // Drawn without a graphics card, everything takes long. The background needs no collection.
  await page.goto('/');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveCSS('opacity', '1', { timeout: 60_000 });
  const size = () => canvas.evaluate((el: HTMLCanvasElement) => [el.width, el.height, el.clientHeight]);
  expect(await size()).toEqual([390, 844, 844]);

  // What Android does: the window changes height, and the large viewport does not.
  await page.evaluate(() => {
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 788 });
    window.dispatchEvent(new Event('resize'));
  });
  expect(await size()).toEqual([390, 844, 844]);

  // A real change, such as turning the phone, is still followed.
  await page.setViewportSize({ width: 844, height: 390 });
  await expect.poll(size, { timeout: 20_000 }).toEqual([844, 390, 390]);
});
