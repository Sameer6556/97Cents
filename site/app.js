// The board of findings. Every number comes from data.json, which the pipeline writes.
import { COLOURS, bars, hundred, money, pairs, ranges, shares, signed, tooltips, weeks } from './charts.js';

const $ = (id) => document.getElementById(id);
const D = await (await fetch('data.json')).json();
const percent = (v) => `${Math.ceil(v * 100 - 0.5)}%`;           // 36.5% reads as 36%, like everywhere else in the project
const names = {                                      // plain words for the checks
  'main: matched DiD': 'The main comparison',
  '+ regression adjustment (doubly robust)': 'With a regression on top',
  'looser caliper (0.2 SD)': 'Looser matching',
  'matching with replacement': 'Look-alikes used more than once',
  'no other campaigns during the wave': 'Only households with no other campaign',
  'propensity only (no exact matching)': 'Matched on one score only',
  'spend + trips only (fewer covariates)': 'Matched on spending and trips only',
  "DR-DiD weighting, no matching (Sant'Anna-Zhao)": 'Weighting instead of matching',
  'placebo: fake start mid-baseline': 'A fake start date',
  'unmatched DiD (no matching)': 'No matching at all',
};
const choices = D.choices.map((c) => ({ ...c, name: names[c.name] ?? c.name, check: /^(placebo|unmatched)/.test(c.name) }));
const others = choices.slice(1).filter((c) => !c.check).map((c) => c.est);
const fake = choices.find((c) => c.name === 'A fake start date');
const ratios = D.before.map((w) => w.recipients / w.others);
const range = (r) => [money(r.est), money(r.lo), money(r.hi)];

const FINDINGS = [
  {
    id: 'gap', tile: 'copper', title: '97 cents, not $29',
    line: 'What a booklet seemed to add to weekly spending, and the best estimate next to similar shoppers.',
    text: `Households with a booklet spent ${money(D.gap.all.est)} a week more than the rest. But the store had mailed its bigger spenders. So each of ${D.gap.pairs.toLocaleString('en-US')} recipients was matched to a similar shopper without a booklet, and the change in their spending was compared. The best estimate is ${money(D.gap.alike.est)} a week. The 95% range runs from ${money(D.gap.alike.lo)} to ${money(D.gap.alike.hi)}, so it could also be nothing.`,
    draw: (w, big) => bars(w, [
      { name: 'Next to everyone else', value: D.gap.all.est, colour: COLOURS.other },
      { name: 'Next to similar shoppers', value: D.gap.alike.est, colour: COLOURS.main },
    ], { big, label: `Next to everyone else ${money(D.gap.all.est)} a week, next to similar shoppers ${money(D.gap.alike.est)}` }),
    table: [['Wave', 'Next to everyone', 'Next to similar shoppers', '95% range'],
      ...D.gap.waves.map((v) => [v.wave, money(v.all), money(v.est), `${money(v.lo)} to ${money(v.hi)}`]),
      ['All', money(D.gap.all.est), money(D.gap.alike.est), `${money(D.gap.alike.lo)} to ${money(D.gap.alike.hi)}`]],
  },
  {
    id: 'before', title: 'They already spent more',
    line: `Weekly spending before each booklet arrived. Recipients spent ${Math.min(...ratios).toFixed(1)} to ${Math.max(...ratios).toFixed(1)} times as much.`,
    text: 'The store chose recipients from what they had bought before. So a simple comparison mostly shows who was chosen, not what the booklet did.',
    draw: (w, big) => pairs(w, D.before.map((v) => ({ name: `Wave ${v.wave}`, values: [v.recipients, v.others] })), ['Recipients', 'Everyone else'], { big, label: 'Weekly spending before each of the four waves, recipients and everyone else' }),
    table: [['Wave', 'Recipients', 'Everyone else', 'Times as much'], ...D.before.map((v, i) => [v.wave, money(v.recipients), money(v.others), ratios[i].toFixed(1)])],
  },
  {
    id: 'used', tile: 'green', title: `${Math.round(D.used * 100)} in 100 used a coupon`,
    line: 'The other 83 never handed one in.',
    text: `Of all the booklets sent in the four waves, only ${percent(D.used)} led to a single coupon being used.`,
    draw: (w, big) => hundred(w, Math.round(D.used * 100), { big, label: `${Math.round(D.used * 100)} of 100 squares filled` }),
    table: [['Recipients', 'Share'], ['Used at least one coupon', percent(D.used)], ['Used none', percent(1 - D.used)]],
  },
  {
    id: 'weeks', title: 'Flat before, small after',
    line: 'The weekly gap between recipients and similar shoppers.',
    text: 'Before the booklet, the two groups move together. That is what a fair comparison needs. After it, the gap stays small and jumps around. The band is the 95% range, and the first and last weeks cover fewer waves.',
    draw: (w, big) => weeks(w, D.weeks, { big, label: 'The weekly gap in spending, from six weeks before the booklet to eight weeks into it' }),
    table: [['Week', 'Gap', '95% range'], ...D.weeks.map((v) => [v.week < 0 ? `${-v.week} before` : v.week + 1, signed(v.est), `${money(v.lo)} to ${money(v.hi)}`])],
  },
  { id: 'try', href: 'who.html', tile: 'dark', big: 'Try it with your own numbers', title: 'Who to mail next', line: 'Change the margin and the cost, and see how many households are worth a booklet.' },
  {
    id: 'who', tile: 'copper', title: 'It matters who gets one',
    line: 'Profit per booklet on two waves the model had never seen. Simulated margins.',
    text: `A model ranked households by how much a booklet should change their spending. On two waves it had never seen, mailing everyone lost ${money(-D.who.all)} per booklet, and its top 30% made ${money(D.who.top)}. That uses a simulated margin and cost. It isn't certain yet: the 95% range of the extra spending still includes zero.`,
    draw: (w, big) => bars(w, [
      { name: 'Mail everyone', value: D.who.all, colour: COLOURS.other },
      { name: "Mail the model's top 30%", value: D.who.top, colour: COLOURS.main },
    ], { big, label: `Mail everyone ${money(D.who.all)}, mail the top 30% ${money(D.who.top)} per booklet` }),
    table: [['Who gets a booklet', 'Profit per booklet, simulated'], ['Everyone', money(D.who.all)], ["The model's top 30%", money(D.who.top)], ['Extra weekly spending of the top 30%, 95% range', `${money(D.who.gain[0])} to ${money(D.who.gain[1])}`]],
  },
  {
    id: 'even', title: 'About break-even',
    line: 'Profit per booklet for the past waves, with its 95% range. Simulated margins.',
    text: `The data has no margins or costs, so this assumes a ${percent(D.even.margin)} margin and ${money(D.even.cost)} per booklet. A booklet then has to add ${money(D.even.needed)} a week to pay for itself. The best estimate is a profit of ${money(D.even.est)} per booklet, somewhere between a loss of ${money(-D.even.lo)} and a profit of ${money(D.even.hi)}.`,
    draw: (w, big) => ranges(w, [{ ...D.even, name: 'Profit per booklet' }], { big, low: -5, high: 5, ticks: [-4, -2, 2, 4], format: money, label: `${money(D.even.est)} per booklet, from ${money(D.even.lo)} to ${money(D.even.hi)}` }),
    table: [['', 'Per booklet'], ['Best estimate', range(D.even)[0]], ['Lowest', range(D.even)[1]], ['Highest', range(D.even)[2]]],
  },
  {
    id: 'quiet', tile: 'blue', title: 'Who is about to stop coming',
    line: `The riskiest 10% of regular shoppers include ${percent(D.quiet.found)} of those who go quiet.`,
    text: `Going quiet means shopping in two or fewer of the next eight weeks. The model was tested on later weeks it had never seen, with a ROC AUC of ${D.quiet.auc}. A simple logistic regression does about as well.`,
    draw: (w, big) => shares(w, [{ name: 'Of regular shoppers', share: 0.1 }, { name: 'Of those who go quiet', share: D.quiet.found }], { big, label: `10% of regular shoppers hold ${percent(D.quiet.found)} of those who go quiet` }),
    table: [["The model's riskiest 10%", 'Share'], ['Of regular shoppers', '10%'], ['Of those who go quiet', percent(D.quiet.found)]],
  },
  {
    id: 'choices', title: 'Seven other ways, the same story',
    line: `They land between ${signed(Math.min(...others))} and ${signed(Math.max(...others))} a week.`,
    text: `Each row is another fair way to do the comparison. They land between ${signed(Math.min(...others))} and ${signed(Math.max(...others))} a week, and most ranges include zero. The two grey rows are checks. A fake start date, where nothing happened, gives ${signed(fake.est)}.`,
    draw: (w, big) => ranges(w, choices, { big, low: -4.5, high: 5.5, ticks: [-4, -2, 2, 4], label: 'The estimate and its range for ten ways of doing the comparison' }),
    table: [['Way of comparing', 'A week', '95% range'], ...choices.map((c) => [c.name, signed(c.est), `${money(c.lo)} to ${money(c.hi)}`])],
  },
  {
    id: 'few', tile: 'green', title: 'One in five shoppers, half the sales',
    line: `The top 20% of households bring in ${percent(D.few)} of spending.`,
    text: `The biggest 20% of households bring in ${percent(D.few)} of all spending. That's why it's tempting to mail them, and why a simple comparison goes wrong.`,
    draw: (w, big) => shares(w, [{ name: 'Of households', share: 0.2 }, { name: 'Of spending', share: D.few }], { big, label: `20% of households bring in ${percent(D.few)} of spending` }),
    table: [['The biggest shoppers', 'Share'], ['Of households', '20%'], ['Of spending', percent(D.few)]],
  },
  {
    id: 'test', tile: 'copper', big: (Math.round(D.test / 100) * 100).toLocaleString('en-US'), title: 'Households a real test needs',
    line: 'On each side, to be sure about an effect this small.',
    text: `The sure way to know is to leave some people out at random. With an effect of ${money(D.gap.alike.est)} a week, each side needs about ${(Math.round(D.test / 100) * 100).toLocaleString('en-US')} households. One wave reaches about a thousand, so the groups left out would have to be added up over several waves.`,
    table: [['', 'Households'], ['Needed on each side', D.test.toLocaleString('en-US')]],
  },
];

// ---- the board

function pin(f) {
  const node = document.createElement(f.href ? 'a' : 'button');
  if (f.href) node.href = f.href; else { node.type = 'button'; node.addEventListener('click', () => { location.hash = f.id; }); }
  node.className = 'pin';
  const art = document.createElement('span');
  art.className = `art ${f.tile ?? ''}`;
  if (f.big) {
    const big = document.createElement('span');
    big.className = 'big';
    big.textContent = f.big;
    art.append(big);
  }
  const title = document.createElement('strong');
  title.textContent = f.title;
  const line = document.createElement('span');
  line.className = 'line';
  line.textContent = f.line;
  node.append(art, title, line);
  return { node, art };
}

const pins = FINDINGS.map((f) => ({ f, ...pin(f) }));
$('board').append(...pins.map((p) => p.node));
let drawn = 0;
function draw() {
  const { clientWidth, firstElementChild } = $('board');
  const width = Math.round(firstElementChild.firstElementChild.getBoundingClientRect().width);
  if (!clientWidth || width === drawn) return;
  drawn = width;
  for (const { f, art } of pins) {
    if (!f.draw) continue;
    const style = getComputedStyle(art);
    art.replaceChildren(f.draw(width - parseFloat(style.paddingLeft) * 2, false));
  }
}
draw();
addEventListener('resize', draw);

// ---- one finding, opened. The address says which, so the back button closes it and a link can open it

const dialog = $('open');
tooltips(dialog);

function table(rows) {
  const t = document.createElement('table');
  const cells = (tr, row, tag) => row.forEach((v, i) => { const c = tr.insertCell?.() ?? null; if (tag === 'td' && i) c.textContent = v; else { const h = document.createElement('th'); h.scope = tag === 'td' ? 'row' : 'col'; h.textContent = v; c.replaceWith(h); } });
  cells(t.createTHead().insertRow(), rows[0], 'th');
  const body = t.createTBody();
  rows.slice(1).forEach((r) => cells(body.insertRow(), r, 'td'));
  return t;
}

function show() {
  const f = FINDINGS.find((x) => x.id === location.hash.slice(1) && !x.href);
  if (!f) { if (dialog.open) dialog.close(); return; }
  $('open-title').textContent = f.title;
  $('open-text').textContent = f.text;
  $('open-table').replaceChildren(table(f.table));
  dialog.querySelector('details').open = false;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  const chart = $('open-chart');
  chart.replaceChildren();
  if (f.draw) chart.append(f.draw(chart.clientWidth, true));
  else { const big = document.createElement('span'); big.className = 'big'; big.textContent = f.big; chart.append(big); }
}

let cameFromBoard = false;
addEventListener('hashchange', (e) => { cameFromBoard = !new URL(e.oldURL).hash; show(); });
const close = () => { if (cameFromBoard) history.back(); else { history.replaceState(null, '', location.pathname); show(); } };
$('close').addEventListener('click', close);
dialog.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
dialog.addEventListener('click', (e) => { if (e.target === dialog) close(); });
show();
