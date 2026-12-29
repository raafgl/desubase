import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';

/** The little that the app needs of Excel and CSV: sheets of text and numbers, there and back. */

export type Cell = string | number;

/* ------------------------------------------------------------------ */
/* CSV                                                                 */
/* ------------------------------------------------------------------ */

const quoted = (cell: Cell) => (/[",\r\n]/.test(String(cell)) ? `"${String(cell).replace(/"/g, '""')}"` : String(cell));
export const writeCsv = (rows: Cell[][]) => rows.map((row) => row.map(quoted).join(',')).join('\r\n');

/** Excel separates with semicolons where the comma is for decimals. The first line says which one it is. */
function separatorOf(text: string) {
  const counts = { ',': 0, ';': 0, '\t': 0 };
  let inQuotes = false;
  for (const char of text) {
    if (char === '"') inQuotes = !inQuotes;
    else if (inQuotes) continue;
    else if (char === '\n') break;
    else if (char in counts) counts[char as keyof typeof counts]++;
  }
  return (Object.keys(counts) as (keyof typeof counts)[]).sort((a, b) => counts[b] - counts[a])[0];
}

export function readCsv(source: string): string[][] {
  const text = source.replace(/^\ufeff/, '');
  const separator = separatorOf(text);
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;
  const endCell = () => {
    row.push(cell);
    cell = '';
  };
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char !== '"') cell += char;
      else if (text[i + 1] === '"') cell += text[++i];
      else inQuotes = false;
    } else if (char === '"' && !cell) inQuotes = true;
    else if (char === separator) endCell();
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      endCell();
      rows.push(row);
      row = [];
    } else cell += char;
  }
  if (cell || row.length) {
    endCell();
    rows.push(row);
  }
  return rows;
}

/* ------------------------------------------------------------------ */
/* Excel                                                               */
/* ------------------------------------------------------------------ */

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const DOCUMENT = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escape = (text: string) =>
  text
    // What XML has no way of writing.
    .replace(/[^\t\n\r\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '')
    .replace(/[&<>"]/g, (char) => ESCAPES[char]);

/** 0 → A, 26 → AA. */
const columnName = (index: number): string =>
  (index >= 26 ? columnName(Math.floor(index / 26) - 1) : '') + String.fromCharCode(65 + (index % 26));
const columnIndex = (reference: string) =>
  [...reference.replace(/\d+$/, '')].reduce((sum, letter) => sum * 26 + letter.charCodeAt(0) - 64, 0) - 1;

export interface Sheet {
  name: string;
  rows: Cell[][];
  widths: number[];
}

/** The first row of each sheet has the headings, and stays in sight. */
export function writeXlsx(sheets: Sheet[]): Uint8Array {
  const cellXml = (cell: Cell, column: number, row: number) => {
    if (cell === '') return '';
    const at = `r="${columnName(column)}${row + 1}"${row ? '' : ' s="1"'}`;
    if (typeof cell === 'number') return `<c ${at}><v>${cell}</v></c>`;
    return `<c ${at} t="inlineStr"><is><t xml:space="preserve">${escape(cell)}</t></is></c>`;
  };
  const relationship = (id: number, type: string, target: string) =>
    `<Relationship Id="rId${id}" Type="${DOCUMENT}/${type}" Target="${target}"/>`;
  const type = (part: string, kind: string) =>
    `<Override PartName="/${part}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${kind}+xml"/>`;

  const files: Record<string, string> = {
    '[Content_Types].xml':
      `<Types xmlns="${PACKAGE}/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
      `<Default Extension="xml" ContentType="application/xml"/>` +
      type('xl/workbook.xml', 'sheet.main') +
      sheets.map((_, i) => type(`xl/worksheets/sheet${i + 1}.xml`, 'worksheet')).join('') +
      type('xl/styles.xml', 'styles') +
      `</Types>`,
    '_rels/.rels': `<Relationships xmlns="${PACKAGE}/relationships">${relationship(1, 'officeDocument', 'xl/workbook.xml')}</Relationships>`,
    'xl/workbook.xml':
      `<workbook xmlns="${MAIN}" xmlns:r="${DOCUMENT}"><sheets>` +
      sheets.map(({ name }, i) => `<sheet name="${escape(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
      `</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':
      `<Relationships xmlns="${PACKAGE}/relationships">` +
      sheets.map((_, i) => relationship(i + 1, 'worksheet', `worksheets/sheet${i + 1}.xml`)).join('') +
      relationship(sheets.length + 1, 'styles', 'styles.xml') +
      `</Relationships>`,
    'xl/styles.xml':
      `<styleSheet xmlns="${MAIN}">` +
      `<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>` +
      `<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>` +
      `<borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs>` +
      `<cellXfs count="2"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/></cellXfs></styleSheet>`,
  };
  sheets.forEach(({ rows, widths }, i) => {
    files[`xl/worksheets/sheet${i + 1}.xml`] =
      `<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0">` +
      `<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
      `<cols>${widths.map((width, n) => `<col min="${n + 1}" max="${n + 1}" width="${width}" customWidth="1"/>`).join('')}</cols>` +
      `<sheetData>${rows
        .map((row, r) => `<row r="${r + 1}">${row.map((cell, c) => cellXml(cell, c, r)).join('')}</row>`)
        .join('')}</sheetData></worksheet>`;
  });
  return zipSync(Object.fromEntries(Object.entries(files).map(([path, xml]) => [path, strToU8(XML + xml)])));
}

/** The first sheet of a file, whichever program saved it. */
export function readXlsx(data: Uint8Array): Cell[][] {
  const files = unzipSync(data, { filter: ({ name }) => /^\/?xl\/.*\.(xml|rels)$/.test(name) });
  const xml = (path: string) => {
    const file = files[path] ?? files[`/${path}`];
    return file && new DOMParser().parseFromString(strFromU8(file), 'application/xml');
  };
  const all = (node: Document | Element, tag: string) => [...node.getElementsByTagNameNS('*', tag)];
  /** Text can come in pieces with different formats. The reading aids for Japanese are not part of it. */
  const textOf = (node: Element) =>
    all(node, 't')
      .filter((piece) => piece.parentElement?.localName !== 'rPh')
      .map((piece) => piece.textContent)
      .join('');

  const workbook = xml('xl/workbook.xml');
  if (!workbook) throw new Error('not a workbook');
  const id = all(workbook, 'sheet')[0]?.getAttributeNS(DOCUMENT, 'id');
  const relationships = xml('xl/_rels/workbook.xml.rels');
  const target = relationships && all(relationships, 'Relationship').find((item) => item.getAttribute('Id') === id);
  const path = target?.getAttribute('Target') ?? 'worksheets/sheet1.xml';
  const sheet = xml(path.startsWith('/') ? path.slice(1) : `xl/${path}`);
  if (!sheet) throw new Error('no sheet');

  const strings = xml('xl/sharedStrings.xml');
  const shared = strings ? all(strings, 'si').map(textOf) : [];
  return all(sheet, 'row').map((row) => {
    const cells: Cell[] = [];
    for (const cell of all(row, 'c')) {
      const reference = cell.getAttribute('r');
      const type = cell.getAttribute('t');
      const value = all(cell, 'v')[0]?.textContent ?? '';
      let content: Cell = value;
      if (type === 's') content = shared[Number(value)] ?? '';
      else if (type === 'inlineStr') content = textOf(cell);
      else if ((!type || type === 'n') && value !== '') content = Number(value);
      cells[reference ? columnIndex(reference) : cells.length] = content;
    }
    return Array.from(cells, (cell) => cell ?? '');
  });
}
