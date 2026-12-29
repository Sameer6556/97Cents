// Small charts as SVG. Every one takes the width it gets.

export const COLOURS = { main: '#1f1f1f', fill: '#f8cb46', other: '#c3c8d2', loss: '#cf3d24', second: '#e07b00', third: '#2a6fdb' };

export const money = (v, digits = 2) => `${v < 0 ? '\u2212' : ''}$${Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
export const signed = (v) => (v > 0 ? '+' : '') + money(v);
export const percent = (v) => `${Math.ceil(v * 100 - 0.5)}%`;    // 36.5% reads as 36%, like everywhere else in the project

export function el(name, attributes = {}, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text !== undefined) node.textContent = text;
  return node;
}

export function frame(width, height, label) {
  return el('svg', { viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': label });
}

// rows of { name, value }: the name above its bar, the number at its end; losses grow to the left
export function bars(width, rows, { label }) {
  const step = 78;
  const room = 84;                                                    // for the numbers
  const svg = frame(width, rows.length * step - 10, label);
  const low = Math.min(0, ...rows.map((r) => r.value));
  const high = Math.max(0, ...rows.map((r) => r.value));
  const left = low < 0 ? room : 0;
  const scale = (width - left - room) / (high - low);
  const zero = left - low * scale;
  rows.forEach((r, i) => {
    const y = i * step;
    const w = Math.max(3, Math.abs(r.value) * scale);
    const loss = r.value < 0;
    svg.append(
      el('text', { x: 0, y: y + 14 }, r.name),
      el('rect', { x: loss ? zero - w : zero, y: y + 24, width: w, height: 34, rx: 4, fill: loss ? COLOURS.loss : r.plain ? COLOURS.other : COLOURS.fill }),
      el('text', { class: 'strong', x: loss ? zero - w - 8 : zero + w + 8, y: y + 46, 'text-anchor': loss ? 'end' : 'start' }, money(r.value)),
    );
  });
  return svg;
}

// pairs of columns, one pair for every group
export function pairs(width, groups, names, { label }) {
  const height = 290;
  const svg = frame(width, height, label);
  const bottom = height - 24;
  const high = Math.max(...groups.flatMap((g) => g.values));
  const slot = width / groups.length;
  const thick = Math.min(40, slot * 0.38);
  const fill = [COLOURS.fill, COLOURS.other];
  names.forEach((name, i) => svg.append(el('rect', { x: i * 134, y: 5, width: 13, height: 13, rx: 3, fill: fill[i] }), el('text', { x: i * 134 + 19, y: 16 }, name)));
  svg.append(el('line', { class: 'zero', x1: 0, x2: width, y1: bottom + 0.5, y2: bottom + 0.5 }));
  groups.forEach((g, i) => {
    const middle = slot * (i + 0.5);
    g.values.forEach((v, k) => {
      const h = (v / high) * (bottom - 56);
      const x = middle + (k ? 1.5 : -thick - 1.5);
      const r = 5;
      const column = el('path', { d: `M${x} ${bottom}v${r - h}a${r} ${r} 0 0 1 ${r} ${-r}h${thick - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - r}z`, fill: fill[k] });
      column.dataset.tip = `${money(v)} a week\n${names[k]}, ${g.name.toLowerCase()}`;
      svg.append(column, el('text', { class: 'strong', x: x + thick / 2, y: bottom - h - 7, 'text-anchor': 'middle' }, `$${Math.round(v)}`));
    });
    svg.append(el('text', { x: middle, y: height - 5, 'text-anchor': 'middle' }, g.name));
  });
  return svg;
}

// a line with its range, before and after a moment
export function weeks(width, points, { label }) {
  const height = 310;
  const svg = frame(width, height, label);
  const left = 44;
  const bottom = height - 40;
  const x = (w) => left + 6 + ((w - points[0].week) / (points.at(-1).week - points[0].week)) * (width - left - 12);
  const limit = 10;
  const y = (v) => bottom / 2 - (v / limit) * (bottom / 2 - 6);
  for (const v of [10, 5, 0, -5, -10]) {
    svg.append(el('line', { class: v ? 'grid' : 'zero', x1: left, x2: width, y1: y(v), y2: y(v) }), el('text', { x: left - 8, y: y(v) + 5, 'text-anchor': 'end' }, money(v, 0)));
  }
  const up = points.map((p) => `${x(p.week)} ${y(p.hi)}`);
  const down = points.map((p) => `${x(p.week)} ${y(p.lo)}`).reverse();
  svg.append(
    el('path', { d: `M${[...up, ...down].join('L')}z`, fill: COLOURS.fill, opacity: 0.42 }),
    el('line', { stroke: COLOURS.main, 'stroke-width': 1.5, 'stroke-dasharray': '6 4', x1: x(-0.5), x2: x(-0.5), y1: 0, y2: bottom }),
    el('path', { d: `M${points.map((p) => `${x(p.week)} ${y(p.est)}`).join('L')}`, fill: 'none', stroke: COLOURS.main, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }),
  );
  for (const p of points) {
    const hit = el('rect', { x: x(p.week) - 14, y: 0, width: 28, height: bottom, fill: 'transparent' });
    hit.dataset.tip = `${signed(p.est)} a week\n95% range ${money(p.lo)} to ${money(p.hi)}\n${p.week < 0 ? `${-p.week} weeks before` : `Week ${p.week + 1} of the booklet`}`;
    svg.append(el('circle', { cx: x(p.week), cy: y(p.est), r: 4.5, fill: COLOURS.main, stroke: '#fff', 'stroke-width': 2 }), hit);
  }
  svg.append(el('text', { x: x(-0.5) - 8, y: bottom + 20, 'text-anchor': 'end' }, 'before'), el('text', { x: x(-0.5) + 8, y: bottom + 20 }, 'booklet in hand'));
  return svg;
}

// one result with its range, on a scale from loss to profit
export function balance(width, { est, lo, hi }, { limit, label }) {
  const svg = frame(width, 176, label);
  const x = (v) => width / 2 + (v / limit) * (width / 2);
  const y = 84;
  svg.append(
    el('rect', { x: 0, y: 30, width: width / 2 - 1, height: 108, rx: 8, fill: '#fde7e2' }),
    el('rect', { x: width / 2 + 1, y: 30, width: width / 2 - 1, height: 108, rx: 8, fill: '#fff1c4' }),
    el('text', { x: 0, y: 18 }, 'Loss'), el('text', { x: width / 2, y: 18, 'text-anchor': 'middle' }, 'Break-even'), el('text', { x: width, y: 18, 'text-anchor': 'end' }, 'Profit'),
    el('line', { x1: width / 2, x2: width / 2, y1: 26, y2: 142, stroke: COLOURS.main, 'stroke-width': 2 }),
    el('line', { x1: x(lo), x2: x(hi), y1: y, y2: y, stroke: COLOURS.main, 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.35 }),
    el('circle', { cx: x(est), cy: y, r: 11, fill: COLOURS.main, stroke: '#fff', 'stroke-width': 3 }),
    el('text', { class: 'strong large', x: x(est) + 6, y: y - 22 }, money(est)),
    el('text', { x: x(lo), y: y + 32, 'text-anchor': 'middle' }, money(lo)), el('text', { x: x(hi), y: y + 32, 'text-anchor': 'middle' }, money(hi)),
  );
  return svg;
}

// whole bars split in two, with the share written on them
export function shares(width, rows, { label }) {
  const svg = frame(width, rows.length * 74 - 12, label);
  rows.forEach((r, i) => {
    const y = i * 74;
    const w = width * r.share;
    svg.append(
      el('text', { x: 0, y: y + 14 }, r.name),
      el('rect', { x: 0, y: y + 24, width, height: 38, rx: 8, fill: '#eceef3' }), el('rect', { x: 0, y: y + 24, width: w, height: 38, rx: 8, fill: COLOURS.fill }),
      el('text', { class: 'strong', x: w > 52 ? 12 : w + 10, y: y + 48 }, percent(r.share)),
    );
  });
  return svg;
}

// a hundred coupons, some of them used
export function hundred(width, filled, { label }) {
  const across = 20;
  const gap = 5;
  const w = (width - (across - 1) * gap) / across;
  const h = w * 1.25;
  const svg = frame(width, 5 * (h + gap) - gap, label);
  for (let i = 0; i < 100; i++) svg.append(el('rect', { x: (i % across) * (w + gap), y: Math.floor(i / across) * (h + gap), width: w, height: h, rx: Math.min(4, w / 5), fill: i < filled ? COLOURS.fill : '#e3e7ee' }));
  return svg;
}

// one tooltip for everything with data-tip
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
}
