// The charts on the front page. Their numbers come from data.json, which the pipeline writes.
import { balance, money, pairs, shares, signed, tooltips, weeks } from './charts.js';

const D = await (await fetch('data.json')).json();
const percent = (v) => `${Math.ceil(v * 100 - 0.5)}%`;           // 36.5% reads as 36%, like everywhere else in the project

const CHARTS = {
  before: {
    draw: (w) => pairs(w, D.before.map((v) => ({ name: `Mailing ${v.wave}`, values: [v.recipients, v.others] })), ['Got a booklet', 'Everyone else'],
      { label: 'Weekly spending before each of the four mailings' }),
    table: [['Mailing', 'Got a booklet', 'Everyone else', 'Times as much'],
      ...D.before.map((v) => [v.wave, money(v.recipients), money(v.others), (v.recipients / v.others).toFixed(1)])],
  },
  weeks: {
    draw: (w) => weeks(w, D.weeks, { label: 'The weekly gap in spending, from six weeks before the booklet to eight weeks into it' }),
    table: [['Week', 'Gap', '95% range'], ...D.weeks.map((v) => [v.week < 0 ? `${-v.week} before` : v.week + 1, signed(v.est), `${money(v.lo)} to ${money(v.hi)}`])],
  },
  even: {
    draw: (w) => balance(w, D.even, { limit: 5, label: `${money(D.even.est)} per booklet, from ${money(D.even.lo)} to ${money(D.even.hi)}` }),
  },
  quiet: {
    draw: (w) => shares(w, [{ name: 'Share of regular shoppers', share: 0.1 }, { name: 'Share of those who go quiet', share: D.quiet.found }],
      { label: `10% of regular shoppers include ${percent(D.quiet.found)} of those who go quiet` }),
  },
};

function table(rows) {
  const t = document.createElement('table');
  const add = (row, cells, tag) => cells.forEach((v, i) => {
    const cell = document.createElement(tag === 'th' || !i ? 'th' : 'td');
    if (cell.tagName === 'TH') cell.scope = tag === 'th' ? 'col' : 'row';
    cell.textContent = v;
    row.append(cell);
  });
  add(t.createTHead().insertRow(), rows[0], 'th');
  const body = t.createTBody();
  rows.slice(1).forEach((r) => add(body.insertRow(), r, 'td'));
  return t;
}

for (const [id, chart] of Object.entries(CHARTS)) {
  if (!chart.table) continue;
  const more = document.createElement('details');
  more.className = 'numbers';
  const title = document.createElement('summary');
  title.textContent = 'Show the numbers';
  const scroll = document.createElement('div');
  scroll.className = 'scroll';
  scroll.tabIndex = 0;
  scroll.append(table(chart.table));
  more.append(title, scroll);
  document.getElementById(id).after(more);
}

function draw() {
  for (const [id, chart] of Object.entries(CHARTS)) {
    const box = document.getElementById(id);
    if (box.clientWidth !== Number(box.dataset.width)) {
      box.dataset.width = box.clientWidth;
      box.replaceChildren(chart.draw(box.clientWidth));
    }
  }
}
draw();
addEventListener('resize', draw);
tooltips(document.body);
