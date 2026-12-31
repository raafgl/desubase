import { createHash } from 'node:crypto';
import { expect, type Page, type Route } from '@playwright/test';

/** Made-up data: nothing here comes from the real collection. */
const read = (id: string, title: string, authors: string) => ({
  id,
  rev: 1000,
  manga: {
    id,
    title,
    authors,
    volumes: 3,
    readingYear: 2025,
    score: 7,
    coverImage: '',
    demography: 'Seinen',
    publisher: 'Editorial Uno',
    notes: '',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
  },
});
const unread = (id: string, title: string, authors: string, more: object = {}) => ({
  id,
  title,
  authors,
  volumes: 4,
  year: 2020,
  status: 'ongoing',
  demography: 'Shonen',
  publisher: 'Editorial Dos',
  url: `https://example.com/series/${id}`,
  ...more,
});

const FILES = {
  'collection.json': { version: 1, docs: [read('m1', 'Faro', 'Ana Prado'), read('m2', 'Marea', 'Luis Vega')] },
  'pending/catalog.json': {
    items: [unread('p1', 'Bosque', 'Eva Luna'), unread('p2', 'Cometa', 'Ivo Sanz'), unread('p3', 'Duna', 'Sara Gil')],
  },
  'pending/reading.json': {
    items: [
      unread('r1', 'Nube', 'Teo Ruiz', { chapter: '12', chapterDate: '2026-12-01' }),
      unread('r2', 'Orilla', 'Mar Coll', { chapter: '30', chapterDate: '2026-12-01' }),
    ],
  },
  'pending/marks.json': { version: 1, docs: [{ id: 'r1', state: 'reading', chapter: '10', rev: 1000 }] },
};

const HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': '*',
};
const shaOf = (data: Buffer) => createHash('sha1').update(data).digest('hex');

/** The part of GitHub that the app uses, in memory. */
export class Store {
  files = new Map(Object.entries(FILES).map(([name, data]) => [name, Buffer.from(JSON.stringify(data))]));
  /** What is answered when a link is pasted. */
  found: object = { error: 'missing' };
  asked: string[] = [];
  /** Answers everything with this code, as when the key has expired. */
  failWith = 0;

  constructor() {
    this.files.set('pending/checked.json', Buffer.from(JSON.stringify({ at: new Date().toISOString() })));
  }

  answer = async (route: Route) => {
    const request = route.request();
    const reply = (status: number, body: unknown) =>
      route.fulfill({ status, headers: HEADERS, contentType: 'application/json', body: JSON.stringify(body) });
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: HEADERS });
    if (this.failWith) return reply(this.failWith, {});
    const path = decodeURIComponent(new URL(request.url()).pathname).replace('/repos/someone/data', '');
    if (!path) return reply(200, { private: true, default_branch: 'main' });
    if (path.startsWith('/git/blobs/')) {
      const file = [...this.files.values()].find((data) => shaOf(data) === path.slice(11));
      return file ? route.fulfill({ status: 200, headers: HEADERS, body: file }) : reply(404, {});
    }
    if (path === '/contents/pending') {
      const names = [...this.files.keys()].filter((name) => name.startsWith('pending/'));
      return reply(
        200,
        names.map((name) => ({ name: name.slice(8), sha: shaOf(this.files.get(name)!) }))
      );
    }
    const name = path.replace('/contents/', '');
    const file = this.files.get(name);
    if (request.method() === 'PUT') {
      const { content, sha } = request.postDataJSON();
      if (sha !== (file && shaOf(file))) return reply(409, {});
      const saved = Buffer.from(content, 'base64');
      this.files.set(name, saved);
      if (name.startsWith('lookups/ask/')) {
        this.asked.push(JSON.parse(saved.toString()).url);
        this.files.set(name.replace('ask', 'found'), Buffer.from(JSON.stringify(this.found)));
      }
      return reply(200, { content: { sha: shaOf(saved) } });
    }
    if (file && name.startsWith('lookups/')) return route.fulfill({ status: 200, headers: HEADERS, body: file });
    return file ? reply(200, { sha: shaOf(file) }) : reply(404, {});
  };

  /** What was decided about a series, as other devices would see it. */
  mark(id: string) {
    const { docs } = JSON.parse(this.files.get('pending/marks.json')!.toString());
    return docs.find((mark: { id: string }) => mark.id === id);
  }
}

/** Opens the app connected to a store, with its three shelves already there. */
export async function openApp(page: Page, prepare?: (files: Store['files']) => void) {
  const store = new Store();
  prepare?.(store.files);
  await page.route('https://api.github.com/**', store.answer);
  await page.addInitScript(() => {
    // It runs on every load, and what the app has kept since must last.
    localStorage['desubase-github'] ??= JSON.stringify({ owner: 'someone', repo: 'data', token: 'key' });
  });
  await page.goto('/');
  await expect(page.locator('.ds-shelves button')).toHaveCount(3);
  return store;
}

export const shelf = (page: Page, name: string) => page.locator('.ds-shelves button', { hasText: name });
export const card = (page: Page, title: string) =>
  page.locator('.series-card', { has: page.getByRole('heading', { name: title, exact: true }) });
export const section = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Secciones' }).getByRole('button', { name });

/** A modal opened from the menu goes back to it. */
export async function closeMenu(page: Page) {
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('.ds-rail.is-open')).toHaveCount(0);
}

/** The menu, from the button that phones and tablets have at the top. */
export async function openFromMenu(page: Page, name: string) {
  await page
    .getByRole('banner')
    .getByRole('button', { name: /^Abrir menú/ })
    .click();
  await page.locator('.ds-act', { hasText: name }).click();
}
