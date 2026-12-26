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
