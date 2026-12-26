import { connect, pollCode } from './connection.js';
import { createResultsChart } from './results.js';
import { headline, letter } from './words.js';

const $ = (id) => document.getElementById(id);
const choices = $('choices');
let state = null;
let mine = null; // the vote the server has confirmed
let sending = null; // the vote on its way
let chart = null;

$('big-screen').href = `/p/${pollCode}/live`;

const connection = connect({
  onState(next) {
    state = next;
    render();
  },
  onChoice(choice) {
    mine = choice;
    render();
  },
});

async function vote(choice) {
  if (sending !== null || choice === mine) return;
  sending = choice;
  render();
  const reply = await connection.vote(choice);
  sending = null;
  if (reply.ok) mine = reply.choice;
  render(reply.ok ? '' : reply.message);
}

function render(problem = '') {
  if (!state) return;
  $('question').textContent = state.question;
  document.title = `${state.question} · Live Poll`;

  if (choices.children.length !== state.options.length) {
    choices.replaceChildren(
      ...state.options.map((text, i) => {
        const button = Object.assign(document.createElement('button'), { type: 'button', className: 'choice', textContent: text });
        button.dataset.letter = letter(i);
        button.style.setProperty('--answer', `var(--answer-${i + 1})`);
        button.style.setProperty('--on', `var(--on-answer-${i + 1}, var(--on-answer))`);
        button.addEventListener('click', () => vote(i));
        return button;
      }),
    );
  }
  const picked = sending ?? mine;
  [...choices.children].forEach((button, i) => {
    button.setAttribute('aria-pressed', String(i === picked));
    button.disabled = !state.open;
  });

  $('message').textContent =
    problem ||
    (!state.open ? 'Voting is closed.'
      : sending !== null ? 'Sending your vote…'
      : mine !== null ? 'Your vote is in. Tap another answer to change it.'
      : 'Tap an answer to vote and see the results.');

  // Results stay hidden until you vote, so the crowd doesn't sway you.
  const show = mine !== null || !state.open;
  $('results').hidden = !show;
  if (show) {
    $('headline').textContent = headline(state);
    chart ??= createResultsChart($('chart'));
    chart.draw(state);
  }
}
