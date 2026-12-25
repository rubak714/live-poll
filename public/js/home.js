import { hostKey, post } from './api.js';

const MIN = 2;
const MAX = 8;
const $ = (id) => document.getElementById(id);
const list = $('options');

function renumber() {
  const items = [...list.children];
  items.forEach((li, i) => {
    li.querySelector('input').setAttribute('aria-label', `Answer ${i + 1}`);
    li.querySelector('input').placeholder = `Answer ${i + 1}`;
    li.querySelector('.remove').setAttribute('aria-label', `Remove answer ${i + 1}`);
    li.querySelector('.remove').hidden = items.length <= MIN;
  });
  $('add').hidden = items.length >= MAX;
}

function addOption() {
  const li = document.createElement('li');
  const input = Object.assign(document.createElement('input'), { maxLength: 60, autocomplete: 'off' });
  const remove = Object.assign(document.createElement('button'), { type: 'button', className: 'remove', textContent: '×' });
  remove.addEventListener('click', () => {
    const next = li.nextElementSibling ?? li.previousElementSibling;
    li.remove();
    renumber();
    next.querySelector('input').focus();
  });
  li.append(input, remove);
  list.append(li);
  renumber();
  return input;
}

for (let i = 0; i < 4; i++) addOption();
$('add').addEventListener('click', () => addOption().focus());

$('create').addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = event.submitter ?? event.target.querySelector('.button');
  $('create-error').textContent = '';
  button.disabled = true;
  try {
    const { code, hostToken } = await post('/api/polls', {
      body: {
        question: $('question').value,
        options: [...list.querySelectorAll('input')].map((input) => input.value),
      },
    });
    localStorage.setItem(hostKey(code), hostToken);
    location.href = `/p/${code}/live`;
  } catch (err) {
    $('create-error').textContent = err.message;
  } finally {
    button.disabled = false;
  }
});

$('join').addEventListener('submit', async (event) => {
  event.preventDefault();
  const code = $('code').value.trim().toUpperCase();
  $('join-error').textContent = '';
  const res = await fetch(`/api/polls/${encodeURIComponent(code)}`).catch(() => null);
  if (res?.ok) location.href = `/p/${code}`;
  else {
    $('join-error').textContent = res?.status === 404
      ? `No poll has the code ${code}. Check it and try again.`
      : "Can't reach the server. Check your connection and try again.";
  }
});
