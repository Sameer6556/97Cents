// The shelves: charts, and the drawers that explain a result.
import { balance, bars, hundred, money, pairs, percent, shares, signed, tooltips, weeks } from './charts.js';
import { results as D } from './mailing.js';

// ---- what is in the drawers. Every number comes from data.json, which the pipeline writes

const CHARTS = {
  gap: {
    title: 'Extra spending a week',
    draw: (w) => bars(w, [{ name: 'Next to everyone else', value: D.gap.all.est, plain: true }, { name: 'Next to similar shoppers', value: D.gap.alike.est }],
      { label: `Next to everyone else ${money(D.gap.all.est)} a week, next to similar shoppers ${money(D.gap.alike.est)}` }),
    table: [['Mailing', 'Next to everyone', 'Next to similar', '95% range'], ...D.gap.waves.map((v) => [v.wave, money(v.all), money(v.est), `${money(v.lo)} to ${money(v.hi)}`]),
      ['All', money(D.gap.all.est), money(D.gap.alike.est), `${money(D.gap.alike.lo)} to ${money(D.gap.alike.hi)}`]],
  },
  before: {
    title: 'Weekly spending before each mailing',
    draw: (w) => pairs(w, D.before.map((v) => ({ name: `Mailing ${v.wave}`, values: [v.recipients, v.others] })), ['Got a booklet', 'Everyone else'], { label: 'Weekly spending before each of the four mailings' }),
    table: [['Mailing', 'Got a booklet', 'Everyone else', 'Times as much'], ...D.before.map((v) => [v.wave, money(v.recipients), money(v.others), (v.recipients / v.others).toFixed(1)])],
  },
  weeks: {
    title: 'Weekly gap between the pairs, with its 95% range',
    draw: (w) => weeks(w, D.weeks, { label: 'The weekly gap in spending, from six weeks before the booklet to eight weeks into it' }),
    table: [['Week', 'Gap', '95% range'], ...D.weeks.map((v) => [v.week < 0 ? `${-v.week} before` : v.week + 1, signed(v.est), `${money(v.lo)} to ${money(v.hi)}`])],
  },
  used: { title: 'Every box is one in a hundred booklets', draw: (w) => hundred(w, Math.round(D.used * 100), { label: `${Math.round(D.used * 100)} of 100 booklets led to a coupon being used` }) },
  few: { title: 'The biggest 20% of households', draw: (w) => shares(w, [{ name: 'Share of households', share: 0.2 }, { name: 'Share of sales', share: D.few }], { label: `20% of households bring in ${percent(D.few)} of sales` }) },
  even: { title: 'Profit per booklet, with its 95% range (simulated)', draw: (w) => balance(w, D.even, { limit: 5, label: `${money(D.even.est)} per booklet, from ${money(D.even.lo)} to ${money(D.even.hi)}` }) },
  who: { title: 'Profit per booklet (simulated)', draw: (w) => bars(w, [{ name: 'Everyone gets one', value: D.who.all }, { name: "Only the model's top 30%", value: D.who.top }], { label: `Everyone ${money(D.who.all)}, the top 30% ${money(D.who.top)} per booklet` }) },
  quiet: { title: "The model's riskiest 10%", draw: (w) => shares(w, [{ name: 'Share of regular shoppers', share: 0.1 }, { name: 'Share of those who go quiet', share: D.quiet.found }], { label: `10% of regular shoppers include ${percent(D.quiet.found)} of those who go quiet` }) },
};

function table(rows) {
  const t = document.createElement('table');
  const add = (row, cells, head) => cells.forEach((v, i) => {
    const cell = document.createElement(head || !i ? 'th' : 'td');
    if (head || !i) cell.scope = head ? 'col' : 'row';
    cell.textContent = v;
    row.append(cell);
  });
  add(t.createTHead().insertRow(), rows[0], true);
  const body = t.createTBody();
  rows.slice(1).forEach((r) => add(body.insertRow(), r));
  return t;
}

function fill(box) {                                        // draws the chart in the width the drawer has now
  const { title, draw, table: rows } = CHARTS[box.dataset.chart];
  const name = document.createElement(box.closest('dialog') ? 'h3' : 'h2');
  name.textContent = title;
  box.replaceChildren(name, draw(box.clientWidth));
  if (!rows) return;
  const more = document.createElement('details');
  more.className = 'numbers';
  const summary = document.createElement('summary');
  summary.textContent = 'Show the numbers';
  const scroll = document.createElement('div');
  scroll.className = 'scroll';
  scroll.tabIndex = 0;
  scroll.append(table(rows));
  more.append(summary, scroll);
  box.append(more);
}

// ---- opening and closing. The address says which drawer is open, so a link can open it and the back button closes it

let here = false;                                           // opened from this page, so going back closes it
function show() {
  const wanted = document.getElementById(location.hash.slice(1));
  document.querySelectorAll('dialog[open]').forEach((d) => { if (d !== wanted) d.close(); });
  if (wanted?.tagName !== 'DIALOG' || wanted.open) return;
  wanted.showModal();
  wanted.scrollTop = 0;
  wanted.querySelectorAll('[data-chart]').forEach(fill);
}
function shut() {
  if (here) { history.back(); return; }
  history.replaceState(null, '', location.pathname);
  show();
}
addEventListener('hashchange', (e) => { here = !new URL(e.oldURL).hash || here; show(); if (!location.hash) here = false; });
const draw = () => document.querySelectorAll('.goods [data-chart], dialog[open] [data-chart]').forEach(fill);
addEventListener('resize', draw);
document.querySelectorAll('dialog').forEach((d) => {
  tooltips(d);
  d.querySelector('header button').addEventListener('click', shut);
  d.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
  d.addEventListener('click', (e) => { if (e.target === d) shut(); });
});
tooltips(document.querySelector('.goods'));
draw();
show();
