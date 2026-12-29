import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { expect, test } from '@playwright/test';

const TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
};

test.use({ serviceWorkers: 'allow' });

test('a new version is announced and opens with one click', async ({ page }) => {
  // A site of its own, to publish on it.
  const site = await mkdtemp(join(tmpdir(), 'desubase-'));
  await cp('dist', site, { recursive: true });
  const server = createServer(async (request, response) => {
    const path = new URL(request.url!, 'http://site').pathname;
    const name = path === '/' ? '/index.html' : path;
    const file = await readFile(join(site, name)).catch(() => null);
    response.writeHead(file ? 200 : 404, { 'Content-Type': TYPES[extname(name)] ?? 'application/octet-stream' });
    response.end(file);
  });
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const address = `http://localhost:${(server.address() as AddressInfo).port}/`;

  try {
    await page.goto(address);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    await expect(page.locator('.ds-notice')).toHaveCount(0);

    const replace = async (name: string, from: RegExp, to: string) => {
      const text = await readFile(join(site, name), 'utf8');
      expect(text).toMatch(from);
      await writeFile(join(site, name), text.replace(from, to));
    };
    await replace('index.html', /<title>Desubase/, '<title>Desubase nueva');
    await replace('sw.js', /url:"index\.html",revision:"[^"]+"/, 'url:"index.html",revision:"next"');

    await page.reload();
    await expect(page.getByText('Hay una versión nueva de Desubase.')).toBeVisible();
    await page.getByRole('button', { name: 'Actualizar', exact: true }).click();
    await expect(page).toHaveTitle('Desubase nueva');
    await expect(page.locator('.ds-notice')).toHaveCount(0);
  } finally {
    server.close();
    await rm(site, { recursive: true });
  }
});
