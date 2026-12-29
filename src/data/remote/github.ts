import type { OwnSeries, PendingSeries } from '../../types';
import type { PendingMark } from '../db';
import {
  type ListName,
  LookupError,
  type LookupResult,
  type PendingStore,
  RemoteError,
  type RemoteDoc,
  type RemoteStore,
} from './types';

/**
 * On any website: a private GitHub repository. `collection.json` holds the
 * series and `covers/` the images. `pending/` has the series still to read and
 * the ones being read: the lists and their covers, which the app only reads, and
 * the marks and what was added here. `lookups/` is for asking about a link: a
 * task of the repository answers. The access key stays in this browser and only ever travels to
 * api.github.com.
 */
export interface GithubConfig {
  owner: string;
  repo: string;
  token: string;
  /** The day the key stops working, as "2027-12-24". GitHub does not tell it to web pages. */
  expires?: string;
}

const API = 'https://api.github.com';
const CONFIG_KEY = 'desubase-github';
const FILE = 'collection.json';
const PENDING = 'pending';
const LISTS: Record<ListName, string> = { pending: 'catalog.json', reading: 'reading.json' };
const CHECKED = 'checked.json';
const POLL_MS = 60_000;
const LOOKUP_POLL_MS = 3_000;
const LOOKUP_LIMIT_MS = 5 * 60_000;
/**
 * When there may be new chapters, in minutes of the UTC day. MANGA Plus publishes at 15:00 (midnight in
 * Japan) and they are listed within 20 minutes; the second time is for the ones that come late.
 */
const CHAPTER_TIMES = [15 * 60 + 20, 17 * 60];
/** GitHub allows about 80 new files a minute. */
const UPLOAD_GAP_MS = 800;

export function readGithubConfig(): GithubConfig | null {
  try {
    return JSON.parse(localStorage.getItem(CONFIG_KEY) ?? 'null');
  } catch {
    return null;
  }
}
export const saveGithubConfig = (config: GithubConfig) => localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
export const clearGithubConfig = () => localStorage.removeItem(CONFIG_KEY);

/** Accepts "owner/repo" or the address of the repository. */
export function parseRepository(value: string) {
  const match = /^(?:https?:\/\/github\.com\/)?([\w-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(value.trim());
  return match ? { owner: match[1], repo: match[2] } : null;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function toBase64(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** The last of those times that has gone by. */
function lastChapterTime(now = Date.now()) {
  const midnight = new Date(now).setUTCHours(0, 0, 0, 0);
  const today = CHAPTER_TIMES.map((minutes) => midnight + minutes * 60_000);
  return [...today.map((time) => time - 86_400_000), ...today].filter((time) => time <= now).at(-1)!;
}

const extension = (blob: Blob) => blob.type.split('/')[1]?.replace('jpeg', 'jpg') || 'jpg';

interface CollectionFile {
  version: 1;
  docs: RemoteDoc[];
}

export function openGithubStore({ owner, repo, token }: GithubConfig): RemoteStore & { check(): Promise<void> } {
  const base = `${API}/repos/${owner}/${repo}`;

  async function call(path: string, init: RequestInit & { raw?: boolean } = {}) {
    const response = await fetch(base + path, {
      ...init,
      cache: 'no-store',
      headers: {
        Accept: init.raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...init.headers,
      },
    });
    if (response.status === 401) throw new RemoteError('auth');
    if (response.status === 403 || response.status === 429) {
      const limited = response.headers.get('x-ratelimit-remaining') === '0' || response.headers.has('retry-after');
      if (!limited && response.status === 403) throw new RemoteError('auth');
      throw new Error('rate limited');
    }
    return response;
  }
  const post = (path: string, body: object, method = 'POST') => call(path, { method, body: JSON.stringify(body) });
  const json = async (response: Response) => {
    if (!response.ok) throw new Error(`GitHub ${response.status}`);
    return response.json();
  };

  let branch = '';
  async function check() {
    const response = await call('');
    if (response.status === 404) throw new RemoteError('missing');
    const info = await json(response);
    if (!info.private) throw new RemoteError('public');
    branch = info.default_branch;
  }

  let etag = '';
  /** The last version read or written, so an unchanged file is not downloaded again. */
  let known: { sha?: string; docs: RemoteDoc[] } = { docs: [] };

  async function read() {
    const response = await call(`/contents/${FILE}`, { headers: etag ? { 'If-None-Match': etag } : {} });
    if (response.status === 304) return known;
    if (response.status === 404) {
      if (!branch) await check();
      return (known = { docs: [] });
    }
    const { sha } = await json(response);
    const file: CollectionFile = await json(await call(`/git/blobs/${sha}`, { raw: true }));
    etag = response.headers.get('etag') ?? '';
    return (known = { sha, docs: file.docs });
  }

  async function write(docs: RemoteDoc[], sha: string | undefined) {
    const file: CollectionFile = { version: 1, docs };
    const bytes = new TextEncoder().encode(JSON.stringify(file, null, 1));
    const response = await post(
      `/contents/${FILE}`,
      { message: 'Update collection', content: toBase64(bytes), sha },
      'PUT'
    );
    // Another device saved first: the caller reads again and merges.
    if (response.status === 409 || response.status === 422) return false;
    const result = await json(response);
    known = { sha: result.content.sha, docs };
    etag = '';
    return true;
  }

  /* The listing of the folder says in one request whether anything in it has changed. */
  let folderEtag = '';
  let folder = new Map<string, string>();

  async function readFolder() {
    const response = await call(`/contents/${PENDING}`, {
      headers: folderEtag ? { 'If-None-Match': folderEtag } : {},
    });
    if (response.status === 304) return;
    const files: { name: string; sha: string }[] = response.status === 404 ? [] : await json(response);
    folder = new Map(files.map((file) => [file.name, file.sha]));
    folderEtag = response.headers.get('etag') ?? '';
  }
  const readFile = async <T>(sha: string): Promise<T> => json(await call(`/git/blobs/${sha}`, { raw: true }));

  /** A file of that folder written from every device: a list in which the newest version of each thing wins. */
  function sharedFile<T extends { id: string; rev: number }>(name: string) {
    let file: { sha?: string; docs: T[] } = { docs: [] };
    const read = async () => {
      const sha = folder.get(name);
      if (sha !== file.sha) file = { sha, docs: sha ? (await readFile<{ docs: T[] }>(sha)).docs : [] };
      return file;
    };
    const push = async (changes: T[]) => {
      for (let attempt = 0; attempt < 5; attempt++) {
        const { sha, docs } = await read();
        const merged = new Map(docs.map((doc) => [doc.id, doc]));
        for (const change of changes)
          if ((merged.get(change.id)?.rev ?? -1) <= change.rev) merged.set(change.id, change);
        const next = [...merged.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
        const bytes = new TextEncoder().encode(JSON.stringify({ version: 1, docs: next }, null, 1));
        const response = await post(
          `/contents/${PENDING}/${name}`,
          { message: 'Update pending series', content: toBase64(bytes), sha },
          'PUT'
        );
        folderEtag = '';
        // Another device saved first: read again and merge.
        if (response.status === 409 || response.status === 422) {
          await wait(300 + Math.random() * 700);
          await readFolder();
          continue;
        }
        const saved: string = (await json(response)).content.sha;
        folder.set(name, saved);
        file = { sha: saved, docs: next };
        return;
      }
      throw new Error('GitHub conflict');
    };
    return { read, push };
  }
  const marks = sharedFile<PendingMark>('marks.json');
  const own = sharedFile<OwnSeries>('own.json');

  let checked: { sha?: string; at: number } = { at: 0 };
  /**
   * Asks the repository to look for new chapters, once after each of the times. Its own schedule can run
   * hours late. With several devices, GitHub only takes the file from the first one.
   */
  async function askForChapters() {
    const due = lastChapterTime();
    const sha = folder.get(CHECKED);
    if (checked.at >= due || !folder.has(LISTS.reading)) return;
    if (sha && sha !== checked.sha) checked = { sha, at: Date.parse((await readFile<{ at: string }>(sha)).at) || 0 };
    if (checked.at >= due) return;
    // Whatever the answer, not again until the next time.
    checked = { sha, at: Date.now() };
    const content = toBase64(new TextEncoder().encode(JSON.stringify({ at: new Date().toISOString() })));
    await post(`/contents/${PENDING}/${CHECKED}`, { message: 'Look for new chapters', content, sha }, 'PUT');
  }

  const pending: PendingStore = {
    async pull(known) {
      await readFolder();
      // The series sync all the same without it.
      await askForChapters().catch((error) => console.warn('[desubase] Could not ask for new chapters', error));
      const lists: Awaited<ReturnType<PendingStore['pull']>>['lists'] = {};
      for (const name of Object.keys(LISTS) as ListName[]) {
        const version = folder.get(LISTS[name]);
        if (!version || version === known[name]) continue;
        const { items } = await readFile<{ items: PendingSeries[] }>(version);
        lists[name] = { version, items };
      }
      return { marks: (await marks.read()).docs, own: (await own.read()).docs, lists };
    },
    async push(changes) {
      // The marks last: they set off the task that looks up the chapters, which needs to know the series.
      if (changes.own.length) await own.push(changes.own);
      if (changes.marks.length) await marks.push(changes.marks);
    },
    async downloadCover(id) {
      const response = await call(`/contents/${PENDING}/covers/${id}.webp`, { raw: true });
      if (!response.ok) throw new Error(`cover ${response.status}`);
      return response.blob();
    },
  };

  async function lookUp(url: string): Promise<LookupResult> {
    const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const content = toBase64(new TextEncoder().encode(JSON.stringify({ url })));
    for (let attempt = 0; ; attempt++) {
      const response = await post(
        `/contents/lookups/ask/${name}.json`,
        { message: 'Look up a series', content },
        'PUT'
      );
      if (response.ok) break;
      // Something else was being saved at the same time.
      if (response.status !== 409 || attempt === 4) throw new LookupError('failed');
      await wait(300 + Math.random() * 700);
    }
    const deadline = Date.now() + LOOKUP_LIMIT_MS;
    while (Date.now() < deadline) {
      await wait(LOOKUP_POLL_MS);
      const response = await call(`/contents/lookups/found/${name}.json`, { raw: true }).catch(() => null);
      if (!response?.ok) continue;
      const answer: Partial<Omit<LookupResult, 'cover'>> & { cover?: boolean; error?: 'missing' | 'failed' } =
        await response.json();
      if (!answer.series) throw new LookupError(answer.error ?? 'failed');
      const image =
        answer.cover && (await call(`/contents/lookups/found/${name}.img`, { raw: true }).catch(() => null));
      return {
        series: answer.series,
        reading: answer.reading,
        cover: image && image.ok ? await image.blob() : undefined,
      };
    }
    throw new LookupError('slow');
  }

  return {
    pending,
    lookUp,
    name: `github:${owner}/${repo}`,
    check,
    async pull() {
      return (await read()).docs;
    },
    async push(changes) {
      for (let attempt = 0; attempt < 5; attempt++) {
        const { sha, docs } = await read();
        const merged = new Map(docs.map((doc) => [doc.id, doc]));
        for (const doc of changes) {
          if ((merged.get(doc.id)?.rev ?? -1) <= doc.rev) merged.set(doc.id, doc);
        }
        const sorted = [...merged.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
        if (await write(sorted, sha)) return;
        etag = '';
        await wait(300 + Math.random() * 700);
      }
      throw new Error('GitHub conflict');
    },
    async uploadCovers(files) {
      const keys = new Map<string, string>();
      // An empty repository has no branch to add files to until it gets its first one.
      const { sha, docs } = await read();
      if (!sha) await write(docs, undefined);
      if (!branch) await check();

      const listing = await call(`/contents/covers?ref=${branch}`);
      const present = new Map<string, string>(
        listing.ok
          ? ((await listing.json()) as { name: string; path: string }[]).map((f) => [f.name.split('.')[0], f.path])
          : []
      );
      const tree: object[] = [];
      for (const { hash, blob } of files) {
        const path = present.get(hash) ?? `covers/${hash}.${extension(blob)}`;
        keys.set(hash, path);
        if (present.has(hash)) continue;
        const content = toBase64(new Uint8Array(await blob.arrayBuffer()));
        const created = await json(await post('/git/blobs', { content, encoding: 'base64' }));
        tree.push({ path, mode: '100644', type: 'blob', sha: created.sha });
        await wait(UPLOAD_GAP_MS);
      }
      if (!tree.length) return keys;

      for (let attempt = 0; attempt < 5; attempt++) {
        const head = (await json(await call(`/git/ref/heads/${branch}`))).object.sha;
        const base_tree = (await json(await call(`/git/commits/${head}`))).tree.sha;
        const next = await json(await post('/git/trees', { base_tree, tree }));
        const commit = await json(
          await post('/git/commits', { message: 'Add covers', tree: next.sha, parents: [head] })
        );
        const moved = await post(`/git/refs/heads/${branch}`, { sha: commit.sha }, 'PATCH');
        if (moved.ok) return keys;
        await wait(300 + Math.random() * 700);
      }
      throw new Error('GitHub conflict');
    },
    async downloadCover(_hash, key) {
      const response = await call(`/contents/${key}`, { raw: true });
      if (!response.ok) throw new Error(`cover ${response.status}`);
      return response.blob();
    },
    subscribe(onChange) {
      const poll = () => document.visibilityState === 'visible' && onChange();
      const timer = setInterval(poll, POLL_MS);
      document.addEventListener('visibilitychange', poll);
      window.addEventListener('online', poll);
      return () => {
        clearInterval(timer);
        document.removeEventListener('visibilitychange', poll);
        window.removeEventListener('online', poll);
      };
    },
  };
}
