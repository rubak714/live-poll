// Draws the README badges as files, so that no picture depends on another website.
// Usage: node scripts/badges.js
import { mkdirSync, writeFileSync } from 'node:fs';

const folder = new URL('../docs/badges/', import.meta.url);
const badges = {
  node: ['Node.js', '22 and 24', '#3f7d20'],
  socketio: ['live updates', 'Socket.IO', '#111827'],
  sqlite: ['data', 'SQLite', '#003b57'],
  chartjs: ['chart', 'Chart.js', '#be185d'],
  playwright: ['tested in', 'Chrome, Firefox, WebKit', '#1d63ed'],
  docker: ['Docker', 'ready', '#0f766e'],
  voters: ['voters', 'simulated', '#c2410c'],
  license: ['license', 'MIT', '#6d28d9'],
};

mkdirSync(folder, { recursive: true });
for (const [file, [name, value, colour]] of Object.entries(badges)) {
  const [left, right] = [name, value].map((text) => Math.round(text.length * 6.8) + 20);
  writeFileSync(
    new URL(`${file}.svg`, folder),
    `<svg xmlns="http://www.w3.org/2000/svg" width="${left + right}" height="24" role="img" aria-label="${name}: ${value}">` +
      `<rect width="${left + right}" height="24" rx="5" fill="${colour}"/>` +
      `<path d="M5 0H${left}V24H5a5 5 0 0 1-5-5V5a5 5 0 0 1 5-5z" fill="#334155"/>` +
      '<g fill="#fff" font-family="Verdana,DejaVu Sans,sans-serif" font-size="11" text-anchor="middle">' +
      `<text x="${left / 2}" y="16">${name}</text>` +
      `<text x="${left + right / 2}" y="16" font-weight="bold">${value}</text></g></svg>\n`,
  );
}
