// How many households are worth a booklet, with the visitor's own numbers. The same sums as the pipeline.
import { COLOURS, el, frame, money, tooltips } from './charts.js';

const $ = (id) => document.getElementById(id);
const [H, { model, who }] = await Promise.all(['households.json', 'data.json'].map(async (f) => (await fetch(f)).json()));
const n = H.uplift.length;
const inputs = ['margin', 'cost', 'weeks', 'trust', 'send'];
const count = (v) => v.toLocaleString('en-US');

const order = (key) => key.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map(([, i]) => i);
const RULES = [
  { name: "The model's order", colour: COLOURS.main, order: order(H.uplift), width: 3 },
  { name: 'Biggest spenders first', colour: COLOURS.second, order: order(H.spend), width: 2 },
  { name: 'Most likely to leave first', colour: COLOURS.third, order: order(H.risk), width: 2 },
  { name: 'At random', colour: COLOURS.other, order: null, width: 2 },
];
$('legend').append(...RULES.map((r) => {
  const li = document.createElement('li');
  const key = document.createElement('i');
  key.style.background = r.colour;
  li.append(key, r.name);
  return li;
}));

let curves = [];
let best = 0;

function work() {
  const [margin, cost, weeks, trust, send] = inputs.map((id) => Number($(id).value));
  $('margin-out').textContent = `${Math.round(margin * 100)}%`;
  $('cost-out').textContent = money(cost);
  $('weeks-out').textContent = weeks;
  $('trust-out').textContent = `${Math.round(trust * 100)}%`;
  $('send-out').textContent = count(send);
  const profit = H.uplift.map((u) => (model.average + trust * (u - model.center)) * weeks * margin - cost);
  const total = profit.reduce((a, b) => a + b, 0);
  best = profit.filter((p) => p > 0).length;
  curves = RULES.map((r) => {
    const line = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) line[i + 1] = r.order ? line[i] + profit[r.order[i]] : (total * (i + 1)) / n;
    return line;
  });
  const [model_, spend] = curves.map((c) => c[send]);
  $('answer').textContent = best ? `${count(best)} of ${count(n)} households are worth a booklet.` : 'No household is worth a booklet at these numbers.';
  const result = (v) => (Math.round(v) < 0 ? `lose ${money(-v, 0)}` : `make ${money(v, 0)}`);
  $('compare').textContent = send
    ? `${count(send)} booklets sent in the model's order should ${result(model_)}. The same number sent to the biggest spenders should ${result(spend)}.`
    : 'Move the first slider to send some.';
  $('r-send').textContent = count(send);
  $('r-gain').textContent = money(model_ + cost * send, 0);
  $('r-cost').textContent = money(-cost * send, 0);
  $('r-name').textContent = Math.round(model_) < 0 ? 'Loss' : 'Profit';
  $('r-profit').textContent = money(Math.abs(model_), 0);
  const at = [...new Set([250, 500, 1000, 1500, 2000, n, best, send])].filter(Boolean).sort((a, b) => a - b);
  const t = document.createElement('table');
  const head = t.createTHead().insertRow();
  ['Booklets', ...RULES.map((r) => r.name)].forEach((v) => { const h = document.createElement('th'); h.scope = 'col'; h.textContent = v; head.append(h); });
  const body = t.createTBody();
  for (const k of at) {
    const row = body.insertRow();
    const h = document.createElement('th');
    h.scope = 'row';
    h.textContent = count(k);
    row.append(h);
    curves.forEach((c) => { row.insertCell().textContent = money(c[k], 0); });
  }
  $('table').replaceChildren(t);
  draw();
}

function nice(v) {
  const size = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map((m) => m * size).find((s) => s >= v);
}

function draw() {
  const send = Number($('send').value);
  const width = $('curves').clientWidth;
  const height = Math.max(280, Math.min(420, width * 0.55));
  const svg = frame(width, height, `Profit by number of booklets. Best at ${count(best)} booklets.`);
  const left = 58;
  const bottom = height - 26;
  const high = Math.max(...curves.map((c) => Math.max(...c)), 1);
  const low = Math.min(...curves.map((c) => Math.min(...c)), 0);
  const step = nice((high - low) / 5);
  const [from, to] = [Math.floor(low / step) * step, Math.ceil(high / step) * step];
  const x = (k) => left + (k / n) * (width - left - 8);
  const y = (v) => 8 + ((to - v) / (to - from)) * (bottom - 8);
  for (let v = from; v <= to + step / 2; v += step) {
    svg.append(el('line', { class: Math.abs(v) < step / 2 ? 'zero' : 'grid', x1: left, x2: width, y1: y(v), y2: y(v) }), el('text', { x: left - 8, y: y(v) + 4, 'text-anchor': 'end' }, money(v, 0)));
  }
  for (const k of width < 460 ? [500, 1000, 1500, 2000] : [250, 500, 750, 1000, 1250, 1500, 1750, 2000]) svg.append(el('text', { x: x(k), y: height - 6, 'text-anchor': 'middle' }, count(k)));
  [...RULES.keys()].reverse().forEach((i) => {
    const points = [];
    for (let k = 0; k <= n; k += 6) points.push(`${x(k).toFixed(1)} ${y(curves[i][k]).toFixed(1)}`);
    svg.append(el('path', { d: `M${points.join('L')}`, fill: 'none', stroke: RULES[i].colour, 'stroke-width': RULES[i].width, 'stroke-linejoin': 'round' }));
  });
  if (best) svg.append(el('circle', { cx: x(best), cy: y(curves[0][best]), r: 6, fill: COLOURS.main, stroke: '#fff', 'stroke-width': 2 }));
  svg.append(el('line', { x1: x(send), x2: x(send), y1: 8, y2: bottom, stroke: COLOURS.text, 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }));
  const hair = el('line', { x1: 0, x2: 0, y1: 8, y2: bottom, stroke: COLOURS.text, 'stroke-width': 1, visibility: 'hidden' });
  const hit = el('rect', { x: left, y: 0, width: width - left, height: bottom, fill: 'transparent' });
  hit.dataset.tip = '';
  hit.addEventListener('pointermove', (e) => {
    const k = Math.max(0, Math.min(n, Math.round(((e.offsetX * (width / svg.clientWidth) - left) / (width - left - 8)) * n)));
    hair.setAttribute('x1', x(k)); hair.setAttribute('x2', x(k)); hair.setAttribute('visibility', 'visible');
    hit.dataset.tip = [`${count(k)} booklets`, ...RULES.map((r, i) => `${money(curves[i][k], 0)}  ${r.name}`)].join('\n');
  });
  hit.addEventListener('pointerleave', () => hair.setAttribute('visibility', 'hidden'));
  svg.append(hair, hit);
  $('curves').replaceChildren(svg);
}

$('caution').textContent = `The chart uses the model's own estimates, so its order always looks best here. On two mailings it had never seen, its top 30% made ${money(who.top)} per booklet and mailing everyone lost ${money(-who.all)}, with simulated margins. That gain isn't certain yet.`;
$('controls').addEventListener('input', work);
$('controls').addEventListener('submit', (e) => e.preventDefault());
addEventListener('resize', draw);
tooltips(document.body);
work();
