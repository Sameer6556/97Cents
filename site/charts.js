// Small charts as SVG. Every one takes the width it gets.

export const COLOURS = { main: '#1c7a43', other: '#b3ad9b', text: '#1d2a21', second: '#e07b00', third: '#2a6fdb' };

export const money = (v, digits = 2) => `${v < 0 ? '\u2212' : ''}$${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const signed = (v) => (v > 0 ? '+' : '') + money(v);

export function el(name, attributes = {}, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

export function frame(width, height, label) {
  return el('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': label });
}

// a column with round corners at the top
function column(x, y, w, h, colour, tip) {
  const r = Math.min(4, w / 2, h / 2);
  const path = el('path', { d: `M${x} ${y + h}v${r - h}a${r} ${r} 0 0 1 ${r} ${-r}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - r}z`, fill: colour });
  path.dataset.tip = tip;
  return path;
}

// pairs of columns, one pair for every group
export function pairs(width, groups, names, { label }) {
  const height = 300;
  const svg = frame(width, height, label);
  const bottom = height - 24;
  const high = Math.max(...groups.flatMap((g) => g.values));
  const slot = width / groups.length;
  const thick = Math.min(34, slot * 0.36);
  names.forEach((name, i) => {
    svg.append(el('rect', { x: i * 134, y: 6, width: 11, height: 11, rx: 3, fill: [COLOURS.main, COLOURS.other][i] }), el('text', { x: i * 134 + 17, y: 16 }, name));
  });
  svg.append(el('line', { class: 'zero', x1: 0, x2: width, y1: bottom + 0.5, y2: bottom + 0.5 }));
  groups.forEach((g, i) => {
    const middle = slot * (i + 0.5);
    g.values.forEach((v, k) => {
      const h = (v / high) * (bottom - 56);
      const x = middle + (k ? 1 : -thick - 1);
      svg.append(column(x, bottom - h, thick, h, [COLOURS.main, COLOURS.other][k], `${money(v)} a week\n${names[k]}, ${g.name.toLowerCase()}`));
      svg.append(el('text', { class: 'strong', x: x + thick / 2, y: bottom - h - 6, 'text-anchor': 'middle' }, `$${Math.round(v)}`));
    });
    svg.append(el('text', { x: middle, y: height - 5, 'text-anchor': 'middle' }, g.name));
  });
  return svg;
}

// a line with its range, before and after a moment
export function weeks(width, points, { label }) {
  const height = 320;
  const svg = frame(width, height, label);
  const left = 44;
  const bottom = height - 44;
  const x = (w) => left + 6 + ((w - points[0].week) / (points.at(-1).week - points[0].week)) * (width - left - 12);
  const limit = 10;
  const y = (v) => bottom / 2 - (v / limit) * (bottom / 2 - 4);
  for (const v of [10, 5, 0, -5, -10]) {
    svg.append(el('line', { class: v ? 'grid' : 'zero', x1: left, x2: width, y1: y(v), y2: y(v) }));
    svg.append(el('text', { x: left - 8, y: y(v) + 5, 'text-anchor': 'end' }, money(v, 0)));
  }
  svg.append(el('line', { stroke: COLOURS.text, 'stroke-width': 1.5, 'stroke-dasharray': '6 4', x1: x(-0.5), x2: x(-0.5), y1: 0, y2: bottom }));
  const up = points.map((p) => `${x(p.week)} ${y(p.hi)}`);
  const down = points.map((p) => `${x(p.week)} ${y(p.lo)}`).reverse();
  svg.append(el('path', { d: `M${[...up, ...down].join('L')}z`, fill: COLOURS.main, opacity: 0.13 }));
  svg.append(el('path', { d: `M${points.map((p) => `${x(p.week)} ${y(p.est)}`).join('L')}`, fill: 'none', stroke: COLOURS.main, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  for (const p of points) {
    svg.append(el('circle', { cx: x(p.week), cy: y(p.est), r: 4.5, fill: COLOURS.main, stroke: '#fff', 'stroke-width': 2 }));
    const hit = el('rect', { x: x(p.week) - 14, y: 0, width: 28, height: bottom, fill: 'transparent' });
    hit.dataset.tip = `${signed(p.est)} a week\n95% range ${money(p.lo)} to ${money(p.hi)}\n${p.week < 0 ? `${-p.week} weeks before` : `Week ${p.week + 1} of the booklet`}`;
    svg.append(hit);
  }
  svg.append(el('text', { x: x(-0.5) - 8, y: bottom + 19, 'text-anchor': 'end' }, 'before'), el('text', { x: x(-0.5) + 8, y: bottom + 19 }, 'booklet in hand'));
  return svg;
}

// one result with its range, on a scale from loss to profit
export function balance(width, { est, lo, hi }, { limit, label }) {
  const svg = frame(width, 176, label);
  const x = (v) => width / 2 + (v / limit) * (width / 2);
  const y = 84;
  svg.append(
    el('rect', { x: 0, y: 30, width: width / 2 - 1, height: 108, rx: 6, fill: '#fbe9e5' }),
    el('rect', { x: width / 2 + 1, y: 30, width: width / 2 - 1, height: 108, rx: 6, fill: '#e4f2e6' }),
    el('text', { x: 0, y: 18 }, 'Loss'), el('text', { x: width / 2, y: 18, 'text-anchor': 'middle' }, 'Break-even'), el('text', { x: width, y: 18, 'text-anchor': 'end' }, 'Profit'),
    el('line', { x1: width / 2, x2: width / 2, y1: 26, y2: 142, stroke: COLOURS.text, 'stroke-width': 2 }),
    el('line', { x1: x(lo), x2: x(hi), y1: y, y2: y, stroke: COLOURS.main, 'stroke-width': 7, 'stroke-linecap': 'round', opacity: 0.45 }),
    el('circle', { cx: x(est), cy: y, r: 11, fill: COLOURS.main, stroke: '#fff', 'stroke-width': 3 }),
    el('text', { class: 'strong large', x: x(est) + 6, y: y - 22 }, money(est)),
    el('text', { x: x(lo), y: y + 32, 'text-anchor': 'middle' }, money(lo)), el('text', { x: x(hi), y: y + 32, 'text-anchor': 'middle' }, money(hi)),
  );
  return svg;
}

// whole bars split in two, with the share written inside
export function shares(width, rows, { label }) {
  const svg = frame(width, rows.length * 62 - 12, label);
  rows.forEach((r, i) => {
    const y = i * 62;
    const w = (width - 2) * r.share;
    const text = `${Math.ceil(r.share * 100 - 0.5)}%`;
    svg.append(el('text', { x: 0, y: y + 13 }, r.name));
    const part = el('rect', { x: 0, y: y + 22, width: w, height: 28, rx: 5, fill: COLOURS.main });
    part.dataset.tip = `${text}\n${r.name}`;
    svg.append(part, el('rect', { x: w + 2, y: y + 22, width: width - w - 2, height: 28, rx: 5, fill: COLOURS.other, opacity: 0.38 }));
    const inside = w > 48;
    svg.append(el('text', { class: inside ? 'on' : 'strong', x: inside ? 10 : w + 12, y: y + 41 }, text));
  });
  return svg;
}

// one tooltip for the page, for anything with data-tip
export function tooltips(root) {
  const tip = document.createElement('div');
  tip.className = 'tip';
  tip.hidden = true;
  root.append(tip);
  const move = (e) => {
    const on = e.target.closest?.('[data-tip]');
    tip.hidden = !on;
    if (!on) return;
    tip.textContent = on.dataset.tip;
    const { width, height } = tip.getBoundingClientRect();
    tip.style.left = `${Math.max(8, Math.min(e.clientX + 14, innerWidth - width - 8))}px`;
    tip.style.top = `${e.clientY - height - 14 < 8 ? e.clientY + 18 : e.clientY - height - 14}px`;
  };
  root.addEventListener('pointermove', move);
  root.addEventListener('pointerdown', move);
  root.addEventListener('pointerleave', () => { tip.hidden = true; });
  return tip;
}
