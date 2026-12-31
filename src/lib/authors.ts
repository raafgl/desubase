import { loose, splitAuthors } from './text';

const wordsOf = (name: string) => name.trim().split(/\s+/);
const looseWords = (name: string) => wordsOf(loose(name).replace(/[^\p{L}\p{N}\s]/gu, ''));
/** The same for every way of writing a name, whatever comes first. "Oku" and "Hiroya Oku" stay apart. */
const keyOf = (name: string) => looseWords(name).sort().join(' ');

/** Always written the other way round. */
const PEN_NAMES = new Set(['isin nisio']);

/** First names that few authors share, so the rest of the collection does not tell them from a surname. */
const FIRST_NAMES =
  'asami fumitaka fumiyo gege harold hidenori kogani lynn mengo moyashi negi nobuhiro seiko shigemitsu shuhei taisho yoshiharu yutaka';

interface Spelling {
  name: string;
  /** How many series read, and how many of the others, write it so. */
  read: number;
  others: number;
}

/**
 * How each author is written, from every way of writing them: the spelling is the one of the series read,
 * and the first name goes before the surname. The `kept` ones stay as they are. Only has the names that change.
 */
export function unifiedNames(
  read: (string | undefined)[],
  others: (string | undefined)[],
  kept: string[] = []
): Map<string, string> {
  const spellings = new Map<string, Spelling>();
  const count = (list: (string | undefined)[], where: 'read' | 'others') => {
    for (const name of list.flatMap(splitAuthors)) {
      const spelling = spellings.get(name) ?? { name, read: 0, others: 0 };
      spelling[where]++;
      spellings.set(name, spelling);
    }
  };
  count(read, 'read');
  count(others, 'others');

  const groups = new Map<string, Spelling[]>();
  /** How many authors have a word as their first name, less those who have it as their surname. */
  const firstness = new Map(FIRST_NAMES.split(' ').map((name) => [name, 3]));
  const learn = (name: string, amount: number) => {
    const words = looseWords(name);
    if (words.length !== 2) return;
    firstness.set(words[0], (firstness.get(words[0]) ?? 0) + amount);
    firstness.set(words[1], (firstness.get(words[1]) ?? 0) - amount);
  };
  for (const spelling of spellings.values()) {
    const key = keyOf(spelling.name);
    groups.set(key, [...(groups.get(key) ?? []), spelling]);
    learn(spelling.name, 1);
  }

  const names = new Map<string, string>();
  for (const group of groups.values()) {
    const settled = group.find((spelling) => kept.includes(spelling.name))?.name;
    const [best] = [...group].sort(
      (a, b) =>
        b.read - a.read ||
        b.others - a.others ||
        Number(/^\p{Lu}/u.test(b.name)) - Number(/^\p{Lu}/u.test(a.name)) ||
        a.name.length - b.name.length
    );
    const words = wordsOf(best.name);
    const [first, last] = looseWords(best.name);
    let name = settled ?? best.name;
    if (!settled && words.length === 2 && !PEN_NAMES.has(keyOf(name))) {
      // What the other authors say about these two words. They cannot speak for themselves.
      group.forEach((spelling) => learn(spelling.name, -1));
      const lead = (firstness.get(last) ?? 0) - (firstness.get(first) ?? 0);
      const isKnown = (firstness.get(last) ?? 0) >= 2;
      group.forEach((spelling) => learn(spelling.name, 1));
      const isTurned = group.some((spelling) => looseWords(spelling.name)[0] !== first);
      // Written one way only, it takes more to say that it is the wrong one. The lists seldom are.
      if (isTurned ? lead > 0 : best.read && isKnown && lead >= 2) name = words.reverse().join(' ');
    }
    for (const spelling of group) if (spelling.name !== name) names.set(spelling.name, name);
  }
  return names;
}

/** The authors of a series with those names, each one once. */
export const renameAuthors = (authors: string | undefined, names: Map<string, string>) =>
  [...new Set(splitAuthors(authors).map((name) => names.get(name) ?? name))].join(', ');

/** The authors as they are already written in the collection, for one that comes from another site. */
export function asWritten(authors: string, known: (string | undefined)[]) {
  const spellings = new Map<string, string>();
  for (const name of known.flatMap(splitAuthors)) if (!spellings.has(keyOf(name))) spellings.set(keyOf(name), name);
  return splitAuthors(authors)
    .map((name) => spellings.get(keyOf(name)) ?? name)
    .join(', ');
}
