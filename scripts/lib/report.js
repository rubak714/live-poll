import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const path = (file) => fileURLToPath(new URL(`../../${file}`, import.meta.url));

/** Replaces the text between the two markers, so that nobody types a result by hand. */
export function writeBlock(file, name, text) {
  const [start, end] = [`<!-- ${name}:start -->`, `<!-- ${name}:end -->`];
  const page = readFileSync(path(file), 'utf8');
  if (!page.includes(start) || !page.includes(end)) throw new Error(`${file} has no block called ${name}`);
  const before = page.slice(0, page.indexOf(start) + start.length);
  writeFileSync(path(file), `${before}\n${text}\n${page.slice(page.indexOf(end))}`);
}

export const table = (head, rows) =>
  [head, head.map(() => '---'), ...rows].map((cells) => `| ${cells.join(' | ')} |`).join('\n');

/** A table for the README. Fixed widths, 840 in total, so that all tables there look alike. */
export const wideTable = (columns, rows) =>
  [
    '<table>',
    `<tr>${columns.map(([name, width]) => `<th width="${width}" align="left">${name}</th>`).join('')}</tr>`,
    ...rows.map((cells) => `<tr>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`),
    '</table>',
  ].join('\n');
