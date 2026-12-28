// Small charts as SVG. Every one takes the width it gets, and is drawn again larger when a finding is opened.

export const COLOURS = { main: '#b4532a', other: '#a3a198', text: '#171717', second: '#257de0', third: '#008a17' };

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

// a bar with a round end; it can grow to the right, to the left, up or down
function bar(x, y, w, h, colour, side, tip) {
  const r = Math.min(4, w / 2, h / 2);
  const corner = {
    right: `M${x} ${y}h${w - r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${r - w}z`,
    left: `M${x + w} ${y}h${r - w}a${r} ${r} 0 0 0 ${-r} ${r}v${h - 2 * r}a${r} ${r} 0 0 0 ${r} ${r}h${w - r}z`,
    up: `M${x} ${y + h}v${r - h}a${r} ${r} 0 0 1 ${r} ${-r}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - r}z`,
  }[side];
  const path = el('path', { d: corner, fill: colour });
  if (tip) path.dataset.tip = tip;
  return path;
}

// rows of { name, value, colour }: the name above its bar, the number at the end
export function bars(width, rows, { format = money, label, big }) {
  const thick = big ? 24 : 18;
  const step = thick + 46;
  const svg = frame(width, rows.length * step - 14, label);
  const low = Math.min(0, ...rows.map((r) => r.value));
  const high = Math.max(0, ...rows.map((r) => r.value));
  const room = big ? 84 : 58;                                          // for the numbers
  const left = low < 0 ? room : 0;
  const scale = (width - left - room) / (high - low);
  const zero = left - low * scale;
  rows.forEach((r, i) => {
    const y = i * step;
    const w = Math.max(2, Math.abs(r.value) * scale);
    svg.append(el('text', { x: 0, y: y + 13 }, r.name));
    svg.append(bar(r.value < 0 ? zero - w : zero, y + 22, w, thick, r.colour, r.value < 0 ? 'left' : 'right', `${format(r.value)}\n${r.name}`));
    svg.append(el('text', { class: 'strong', x: r.value < 0 ? zero - w - 7 : zero + w + 7, y: y + 22 + thick / 2 + 5, 'text-anchor': r.value < 0 ? 'end' : 'start' }, format(r.value)));
  });
  return svg;
}

// pairs of columns, one pair for every group
export function pairs(width, groups, names, { label, big }) {
  const height = big ? 300 : 176;
  const svg = frame(width, height, label);
  const top = big ? 40 : 46;
  const bottom = height - 24;
  const high = Math.max(...groups.flatMap((g) => g.values));
  const slot = width / groups.length;
  const thick = Math.min(24, slot * 0.32);
  names.forEach((name, i) => {
    const x = big ? i * 130 : 0;
    const y = big ? 6 : i * 18;
    svg.append(el('rect', { x, y, width: 11, height: 11, rx: 3, fill: [COLOURS.main, COLOURS.other][i] }), el('text', { x: x + 17, y: y + 10 }, name));
  });
  svg.append(el('line', { class: 'zero', x1: 0, x2: width, y1: bottom + 0.5, y2: bottom + 0.5 }));
  groups.forEach((g, i) => {
    const middle = slot * (i + 0.5);
    g.values.forEach((v, k) => {
      const h = (v / high) * (bottom - top - (big ? 16 : 0));
      const x = middle + (k ? 1 : -thick - 1);
      svg.append(bar(x, bottom - h, thick, h, [COLOURS.main, COLOURS.other][k], 'up', `${money(v)} a week\n${names[k]}, ${g.name.toLowerCase()}`));
      if (big) svg.append(el('text', { class: 'strong', x: x + thick / 2, y: bottom - h - 6, 'text-anchor': 'middle' }, `$${Math.round(v)}`));
    });
    svg.append(el('text', { x: middle, y: height - 6, 'text-anchor': 'middle' }, big ? g.name : String(i + 1)));
  });
  return svg;
}

// a line with its range, before and after a moment
export function weeks(width, points, { label, big }) {
  const height = big ? 320 : 170;
  const svg = frame(width, height, label);
  const left = big ? 44 : 0;
  const bottom = height - (big ? 44 : 24);
  const x = (w) => left + 6 + ((w - points[0].week) / (points.at(-1).week - points[0].week)) * (width - left - 12);
  const limit = 10;
  const y = (v) => bottom / 2 - (v / limit) * (bottom / 2 - 4);
  if (big) {
    for (const v of [10, 5, 0, -5, -10]) {
      svg.append(el('line', { class: v ? 'grid' : 'zero', x1: left, x2: width, y1: y(v), y2: y(v) }));
      svg.append(el('text', { x: left - 8, y: y(v) + 4, 'text-anchor': 'end' }, money(v, 0)));
    }
  } else svg.append(el('line', { class: 'zero', x1: 0, x2: width, y1: y(0), y2: y(0) }));
  svg.append(el('line', { stroke: COLOURS.text, 'stroke-width': 1.5, 'stroke-dasharray': '6 4', x1: x(-0.5), x2: x(-0.5), y1: 0, y2: bottom }));
  const up = points.map((p) => `${x(p.week)} ${y(p.hi)}`);
  const down = points.map((p) => `${x(p.week)} ${y(p.lo)}`).reverse();
  svg.append(el('path', { d: `M${[...up, ...down].join('L')}z`, fill: COLOURS.main, opacity: 0.13 }));
  svg.append(el('path', { d: `M${points.map((p) => `${x(p.week)} ${y(p.est)}`).join('L')}`, fill: 'none', stroke: COLOURS.main, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  if (big) {
    for (const p of points) {
      svg.append(el('circle', { cx: x(p.week), cy: y(p.est), r: 4.5, fill: COLOURS.main, stroke: '#fff', 'stroke-width': 2 }));
      const hit = el('rect', { x: x(p.week) - 18, y: 0, width: 36, height: bottom, fill: 'transparent' });
      hit.dataset.tip = `${signed(p.est)} a week\n95% range ${money(p.lo)} to ${money(p.hi)}\n${p.week < 0 ? `${-p.week} weeks before` : `Week ${p.week + 1} of the booklet`}`;
      svg.append(hit);
    }
  }
  svg.append(el('text', { x: x(-0.5) - 8, y: bottom + 18, 'text-anchor': 'end' }, 'before'), el('text', { x: x(-0.5) + 8, y: bottom + 18 }, big ? 'booklet in hand' : 'after'));
  return svg;
}

// a hundred squares, some of them filled
export function hundred(width, filled, { label }) {
  const size = Math.min(width, 380);
  const svg = frame(width, size, label);
  const gap = size * 0.018;
  const side = (size - 9 * gap) / 10;
  for (let i = 0; i < 100; i++) {
    svg.append(el('rect', {
      x: (i % 10) * (side + gap), y: Math.floor(i / 10) * (side + gap), width: side, height: side, rx: side * 0.24,
      fill: i < filled ? COLOURS.main : COLOURS.other, opacity: i < filled ? 1 : 0.38,
    }));
  }
  return svg;
}

// estimates with their ranges, one under the other
export function ranges(width, rows, { label, big, low, high, format = signed, ticks = [] }) {
  const single = !big && rows.length === 1;            // one row has room for its numbers
  const step = big ? 46 : single ? 34 : 15;
  const top = big ? 4 : single ? 20 : 8;
  const height = top + rows.length * step + (big || !single ? 26 : 14);
  const svg = frame(width, height, label);
  const x = (v) => ((v - low) / (high - low)) * (width - 16) + 8;
  const end = top + rows.length * step;
  for (const t of big ? ticks : []) {
    svg.append(el('line', { class: 'grid', x1: x(t), x2: x(t), y1: 0, y2: end }), el('text', { x: x(t), y: end + 18, 'text-anchor': 'middle' }, money(t, 0)));
  }
  svg.append(el('line', { class: 'zero', x1: x(0), x2: x(0), y1: 0, y2: end }));
  if (!big && !single) svg.append(el('text', { x: x(0), y: end + 18, 'text-anchor': 'middle' }, 'no effect'));
  rows.forEach((r, i) => {
    const y = top + i * step + (big ? 30 : single ? 12 : 6);
    const colour = r.check ? COLOURS.other : COLOURS.main;
    if (big) svg.append(el('text', { x: 0, y: y - 14 }, r.name));
    svg.append(el('line', { x1: x(r.lo), x2: x(r.hi), y1: y, y2: y, stroke: colour, 'stroke-width': big ? 3 : 2, 'stroke-linecap': 'round', opacity: 0.55 }));
    svg.append(el('circle', { cx: x(r.est), cy: y, r: big ? 6 : 4, fill: colour, stroke: '#fff', 'stroke-width': big ? 2 : 1.5 }));
    if (single) {
      svg.append(el('text', { class: 'strong', x: x(r.est) + 6, y: y - 14 }, format(r.est)));
      svg.append(el('text', { x: x(r.lo), y: y + 24, 'text-anchor': 'middle' }, format(r.lo)), el('text', { x: x(r.hi), y: y + 24, 'text-anchor': 'middle' }, format(r.hi)));
    }
    if (big) {
      const hit = el('rect', { x: 0, y: y - 24, width, height: step, fill: 'transparent' });
      hit.dataset.tip = `${format(r.est)}\n95% range ${money(r.lo)} to ${money(r.hi)}\n${r.name}`;
      svg.append(hit);
    }
  });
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
    const number = el('text', { class: 'strong', x: inside ? 10 : w + 12, y: y + 41 }, text);
    if (inside) number.style.fill = '#fff';
    svg.append(number);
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
