import { hostKey, post } from './api.js';
import { connect, pollCode } from './connection.js';
import { createResultsChart } from './results.js';
import { headline, percentages } from './words.js';

const $ = (id) => document.getElementById(id);
const chart = createResultsChart($('chart'), { large: true });
let open = true;

connect({
  onState(state) {
    open = state.open;
    $('question').textContent = state.question;
    document.title = `${state.question} · Live Poll`;
    $('headline').textContent = headline(state);
    $('votes').textContent = state.total.toLocaleString();
    $('screens').textContent = state.screens.toLocaleString();
    $('voting').textContent = open ? 'Open' : 'Closed';
    $('voting').dataset.open = open;
    $('toggle').textContent = open ? 'Close voting' : 'Reopen voting';
    chart.draw(state);
    const percent = percentages(state.counts);
    $('table').replaceChildren(
      ...state.options.map((option, i) => {
        const row = document.createElement('tr');
        row.append(
          ...[option, state.counts[i].toLocaleString(), `${percent[i]}%`].map((text) =>
            Object.assign(document.createElement('td'), { textContent: text }),
          ),
        );
        return row;
      }),
    );
  },
  onChoice() {},
});

// ---- Host controls, only in the browser that made the poll ----------------

const token = localStorage.getItem(hostKey(pollCode));
$('host').hidden = !token;

async function hostAction(action) {
  $('host-error').textContent = '';
  try {
    await post(`/api/polls/${pollCode}/${action}`, { token });
  } catch (err) {
    $('host-error').textContent = err.message;
  }
}
$('toggle').addEventListener('click', () => hostAction(open ? 'close' : 'open'));
$('reset').addEventListener('click', () => $('confirm-reset').showModal());
$('confirm-reset').addEventListener('close', (event) => {
  if (event.target.returnValue === 'reset') hostAction('reset');
  event.target.returnValue = '';
});

// ---- Sharing --------------------------------------------------------------

$('code').textContent = pollCode;
$('qr').src = `/api/polls/${pollCode}/qr.svg`;
$('csv').href = `/api/polls/${pollCode}/results.csv`;

// Without an answer, this page's own address is still a good guess.
const { url } = await fetch(`/api/polls/${pollCode}/share`)
  .then((res) => res.json())
  .catch(() => ({ url: `${location.origin}/p/${pollCode}` }));
$('share-url').href = url;
$('share-url').textContent = url.replace(/^https?:\/\//, '');
$('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(url);
    $('copy').textContent = 'Link copied';
  } catch {
    // Browsers only allow the clipboard on HTTPS and localhost.
    getSelection().selectAllChildren($('share-url'));
    $('copy').textContent = 'Link selected, copy it';
  }
  setTimeout(() => ($('copy').textContent = 'Copy link'), 2000);
});
