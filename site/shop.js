// What every page has: the mailing at the top and the search box.
import { money } from './charts.js';
import { follow, settings, total } from './mailing.js';

const $ = (id) => document.getElementById(id);

// ---- the mailing

follow(() => {
  const profit = Math.round(total());
  $('cart-count').textContent = settings.send ? `${settings.send.toLocaleString('en-US')} booklets` : 'No booklets yet';
  $('cart-total').textContent = profit < 0 ? `${money(-profit, 0)} loss` : `${money(profit, 0)} profit`;
});

// ---- search

const SHELF = [   // title, more words to find it by, where it is
  ['What a booklet added', '97 cents effect best estimate gap', 'happened.html#gap'],
  ['Spending before any booklet', 'bias chosen picked bigger shoppers', 'happened.html#before'],
  ['A made-up start date', 'test placebo fake check weeks fair comparison pairs', 'fair-test.html'],
  ['Booklets that led to a coupon', 'used redeemed', 'happened.html#used'],
  ['Sales from the top 20%', 'big shoppers households', 'happened.html#few'],
  ['Extra shopping that pays for one', 'break-even cost', 'worth-it.html#needed'],
  ['Profit per booklet so far', 'worth it money margin', 'worth-it.html#even'],
  ['Profit if everyone gets one', 'loss', 'who.html'],
  ['Profit if the top 30% get one', 'model uplift target', 'who.html'],
  ['Shoppers about to leave', 'quiet churn risk regulars', 'leaving.html'],
  ['Households a sure test needs', 'random holdout experiment', 'fair-test.html'],
  ['Your next mailing', 'planner margin cost weeks sliders own numbers', 'planner.html'],
  ['How it was checked', 'method matching data limits', 'method.html'],
  ['Is this a real store?', 'data 84.51 households question', 'questions.html'],
  ['Are the profits real?', 'simulated margins question', 'questions.html'],
  ['Dashboard', 'streamlit app look up household', 'https://97cents.streamlit.app/'],
  ['Privacy', 'cookies trackers', 'privacy.html'],
  ['Credits', 'data licence terms', 'credits.html'],
];
const box = $('search');
const list = $('found');
let at = -1;

function pick(i) {
  const rows = [...list.children].filter((r) => r.role === 'option');
  at = rows.length ? (i + rows.length) % rows.length : -1;
  rows.forEach((r, k) => r.setAttribute('aria-selected', k === at));
  box.setAttribute('aria-activedescendant', rows[at]?.id ?? '');
}

function look() {
  const words = box.value.toLowerCase().split(/\s+/).filter(Boolean);
  const hits = words.length ? SHELF.filter(([title, more]) => words.every((w) => `${title} ${more}`.toLowerCase().includes(w))).slice(0, 7) : [];
  list.replaceChildren(...hits.map(([title, , href], i) => {
    const row = document.createElement('li');
    row.role = 'option';
    row.id = `found-${i}`;
    const link = document.createElement('a');
    link.href = href;
    link.tabIndex = -1;
    link.textContent = title;
    row.append(link);
    return row;
  }));
  if (words.length && !hits.length) {
    const row = document.createElement('li');
    row.className = 'none';
    row.textContent = 'Nothing on the shelf for that. Try "profit" or "coupon".';
    list.append(row);
  }
  list.hidden = !words.length;
  box.setAttribute('aria-expanded', !list.hidden);
  pick(0);
}

const shut = () => { list.hidden = true; box.setAttribute('aria-expanded', false); };
box.addEventListener('input', look);
box.addEventListener('focus', () => { if (box.value) look(); });
box.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown') pick(at + 1);
  else if (e.key === 'ArrowUp') pick(at - 1);
  else if (e.key === 'Enter') list.querySelector('[aria-selected="true"] a')?.click();
  else if (e.key === 'Escape') shut();
  else return;
  e.preventDefault();
});
list.addEventListener('click', (e) => { if (e.target.closest('a')) { shut(); box.value = ''; box.blur(); } });
document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.search')) shut(); });
