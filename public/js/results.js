/* global Chart */
import { letter, percentages, plural } from './words.js';

const FONT = "'Bricolage Grotesque', system-ui, sans-serif";
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const darkMode = matchMedia('(prefers-color-scheme: dark)');

function wrap(ctx, text, maxWidth, maxLines = 2) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const line = lines.at(-1);
    const next = line ? `${line} ${word}` : word;
    if (!line || ctx.measureText(next).width <= maxWidth) lines[lines.length - 1] = next;
    else if (lines.length < maxLines) lines.push(word);
    else {
      lines[lines.length - 1] = `${line}…`;
      break;
    }
  }
  return lines.map((line) => {
    if (ctx.measureText(line).width <= maxWidth) return line;
    let cut = line;
    while (cut && ctx.measureText(`${cut}…`).width > maxWidth) cut = cut.slice(0, -1);
    return `${cut}…`;
  });
}

/**
 * A bar per answer, each drawn as a share of all votes on a 0 to 100% track.
 * Answer text sits above its bar so long answers fit on a narrow phone.
 */
export function createResultsChart(canvas, { large = false } = {}) {
  const css = getComputedStyle(document.documentElement);
  const color = (name) => css.getPropertyValue(name).trim();
  const box = canvas.parentElement;
  let state = null;

  const size = () => {
    const big = large && box.clientWidth > 640;
    return big ? { text: 22, bar: 26, row: 106 } : { text: 16, bar: 16, row: 84 };
  };

  const labels = {
    id: 'rows',
    beforeDatasetsDraw(chart) {
      if (!state) return;
      const { ctx, chartArea: area } = chart;
      const { text, bar } = size();
      const percent = percentages(state.counts);
      ctx.save();
      chart.getDatasetMeta(0).data.forEach((element, i) => {
        const top = element.y - bar / 2;
        ctx.fillStyle = color('--track');
        ctx.beginPath();
        ctx.roundRect(area.left, top, area.width, bar, 4);
        ctx.fill();

        const value = `${plural(state.counts[i], 'vote')} · ${percent[i]}%`;
        const baseline = top - text * 0.6;
        ctx.fillStyle = color('--ink');
        ctx.font = `600 ${text}px ${FONT}`;
        ctx.textAlign = 'right';
        ctx.fillText(value, area.right, baseline);
        const badge = text * 1.35;
        const indent = badge + text * 0.5;
        const room = area.width - ctx.measureText(value).width - text - indent;
        ctx.textAlign = 'left';
        const lines = wrap(ctx, state.options[i], room);
        lines.forEach((line, n) => {
          ctx.fillText(line, area.left + indent, baseline - (lines.length - 1 - n) * text * 1.15);
        });

        ctx.fillStyle = color(`--answer-${i + 1}`);
        ctx.beginPath();
        ctx.roundRect(area.left, baseline - badge * 0.76, badge, badge, 5);
        ctx.fill();
        ctx.fillStyle = color(`--on-answer-${i + 1}`) || color('--on-answer');
        ctx.font = `700 ${text * 0.85}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.fillText(letter(i), area.left + badge / 2, baseline - badge * 0.02);
      });
      ctx.restore();
    },
  };

  const chart = new Chart(canvas, {
    type: 'bar',
    data: { labels: [], datasets: [{ data: [], borderRadius: 4, borderSkipped: 'start' }] },
    options: {
      indexAxis: 'y',
      maintainAspectRatio: false,
      animation: reducedMotion.matches ? false : { duration: 350, easing: 'easeOutCubic' },
      events: [], // every value is already written beside its bar
      scales: { x: { display: false, min: 0, max: 100 }, y: { display: false } },
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
    },
    plugins: [labels],
  });

  function layout() {
    if (!state) return;
    const { bar, row } = size();
    box.style.height = `${state.options.length * row}px`;
    chart.data.datasets[0].barThickness = bar;
    chart.data.datasets[0].backgroundColor = state.options.map((_, i) => color(`--answer-${i + 1}`));
  }
  const redraw = () => {
    layout();
    chart.update('none');
  };
  let width = 0;
  new ResizeObserver(() => {
    if (box.clientWidth !== width) {
      width = box.clientWidth;
      redraw();
    }
  }).observe(box);
  darkMode.addEventListener('change', redraw);
  document.fonts.load(`600 16px ${FONT}`).then(redraw);

  return {
    draw(next) {
      const percent = percentages(next.counts);
      state = next;
      layout();
      chart.data.labels = next.options;
      chart.data.datasets[0].data = next.counts.map((n) => (next.total ? (n / next.total) * 100 : 0));
      canvas.setAttribute(
        'aria-label',
        next.options.map((o, i) => `${o}: ${plural(next.counts[i], 'vote')}, ${percent[i]}%`).join('. '),
      );
      chart.update();
    },
  };
}
