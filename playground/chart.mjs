// Small SVG charts. One series or two, labelled directly, tap to read a value.
export const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
export const add = (parent, ...children) => { parent.append(...children); return parent; };
export const svg = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text !== undefined) n.textContent = text;
  return n;
};
export const num = (x, places = 2) => (Math.abs(x) < 0.5 / 10 ** places ? 0 : x).toFixed(places);
export const percent = p => (p * 100).toFixed(p < 0.095 ? 1 : 0) + '%';

// series: [{name, points: [[x, y], ...]}]; marker: [x, y] highlights one spot.
export function lineChart({series, x, y, xLabel, yLabel, marker, label}) {
  const W = 340, H = 200, L = 40, R = 12, T = 22, B = 34;
  const px = v => L + (v - x[0]) / (x[1] - x[0]) * (W - L - R);
  const py = v => H - B - (Math.min(y[1], Math.max(y[0], v)) - y[0]) / (y[1] - y[0]) * (H - T - B);
  const art = svg('svg', {viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': label || yLabel + ' against ' + xLabel});
  for (const v of [y[0], (y[0] + y[1]) / 2, y[1]]) art.append(svg('line', {x1: L, x2: W - R, y1: py(v), y2: py(v), class: 'grid'}), svg('text', {x: L - 5, y: py(v) + 4, class: 'end'}, +v.toFixed(2)));
  for (const v of [x[0], (x[0] + x[1]) / 2, x[1]]) art.append(svg('text', {x: px(v), y: H - B + 15, class: 'mid'}, +v.toFixed(2)));
  art.append(svg('text', {x: W - R, y: H - 4, class: 'end'}, xLabel), svg('text', {x: 4, y: 13}, yLabel));
  series.forEach((s, i) => {
    if (!s.points.length) return;
    art.append(svg('polyline', {points: s.points.map(([a, b]) => px(a) + ',' + py(b)).join(' '), class: 'line s' + i}));
    if (series.length > 1) { const [a, b] = s.points.at(-1); art.append(svg('text', {x: px(a), y: py(b) - 6, class: 'end'}, s.name)); }
  });
  if (marker) art.append(svg('circle', {cx: px(marker[0]), cy: py(marker[1]), r: 6, class: 'spot'}));
  const tip = svg('text', {x: W - R, y: 13, class: 'end tip'});
  art.append(tip);
  art.onclick = e => {
    const r = art.getBoundingClientRect(), at = x[0] + ((e.clientX - r.left) / r.width * W - L) / (W - L - R) * (x[1] - x[0]);
    tip.textContent = series.filter(s => s.points.length).map(s => {
      const p = s.points.reduce((best, q) => Math.abs(q[0] - at) < Math.abs(best[0] - at) ? q : best);
      return `${series.length > 1 ? s.name + ' ' : ''}${xLabel} ${+p[0].toFixed(2)}: ${num(p[1])}`;
    }).join(' · ');
  };
  return art;
}
export const sample = (fn, [from, to], n = 80) => Array.from({length: n + 1}, (_, i) => { const x = from + (to - from) * i / n; return [x, fn(x)]; });

export function bars(items, chosen = -1) {
  return add(el('div'), ...items.map(([name, p], i) => {
    const fill = el('b'); fill.style.width = Math.max(0, Math.min(1, p)) * 100 + '%';
    return add(el('div', undefined, 'bar' + (i === chosen ? ' chosen' : '')), el('span', name), add(el('i'), fill), el('span', percent(p)));
  }));
}
export function slider(name, min, max, step, value, onInput) {
  const input = el('input'), text = el('span');
  Object.assign(input, {type: 'range', min, max, step, value});
  const show = () => text.textContent = `${name}: ${+(+input.value).toFixed(2)}`;
  input.oninput = () => { show(); onInput(+input.value); };
  show();
  return add(el('label', undefined, 'slide'), text, input);
}
export function button(text, action, cls) {
  const b = el('button', text, cls); b.type = 'button'; b.onclick = action; return b;
}
// A question to answer before reading on.
export function quiz(question, options, right, why) {
  const box = add(el('div', undefined, 'quiz'), el('strong', 'Check yourself: ' + question));
  const say = el('p'); say.setAttribute('aria-live', 'polite');
  const row = add(el('div', undefined, 'row'), ...options.map((o, i) => button(o, () => {
    say.textContent = i === right ? 'Yes. ' + why : 'Not quite. Have another look and try again.';
  })));
  return add(box, row, say);
}
