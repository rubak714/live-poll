import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('..', import.meta.url));
const pages = globSync('{*.md,docs/**/*.md}', { cwd: project });

/** The way GitHub turns a heading into a jump link. */
const anchor = (heading) =>
  heading.replace(/[`*]/g, '').trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').replace(/\s/g, '-');
const anchors = (text) => [...text.matchAll(/^#+ (.+)$/gm)].map(([, heading]) => anchor(heading));

test('every link and picture in the documents leads somewhere', () => {
  assert.ok(pages.length > 5);
  const broken = [];
  for (const page of pages) {
    const text = readFileSync(join(project, page), 'utf8').replace(/```.*?```/gs, '');
    const links = [...text.matchAll(/\]\(([^)\s]+)\)|(?:src|href)="([^"]+)"/g)].map((m) => m[1] ?? m[2]);
    for (const link of links.filter((l) => !/^(https?:|\.\.\/\.\.\/)/.test(l) || l.startsWith('../../src'))) {
      const [file, jump] = link.split('#');
      const target = file ? join(project, dirname(page), file) : join(project, page);
      if (!existsSync(target)) broken.push(`${page}: ${link}`);
      else if (jump && !anchors(readFileSync(target, 'utf8')).includes(jump)) broken.push(`${page}: ${link}`);
    }
  }
  assert.deepEqual(broken, []);
});

test('all tables in the README have the same width', () => {
  const readme = readFileSync(join(project, 'README.md'), 'utf8');
  const heads = readme.match(/<tr><th.*<\/tr>/g);
  assert.equal(heads.length, readme.match(/<table>/g).length);
  for (const head of heads) {
    const widths = [...head.matchAll(/width="(\d+)"/g)].map(([, width]) => Number(width));
    assert.equal(widths.reduce((a, b) => a + b), 840, head);
  }
  assert.doesNotMatch(readme, /^\|/m, 'Markdown tables choose their own width');
});
