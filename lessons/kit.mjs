// Building blocks shared by every chapter, so each one reads in the same order.
export function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
export function add(parent, ...children) {
  parent.append(...children);
  return parent;
}
export function card(title, cls = '') {
  return add(el('section', undefined, ('card ' + cls).trim()), el('h2', title));
}

export function svg(tag, attrs = {}, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attrs)) node.setAttribute(name, value);
  if (text !== undefined) node.textContent = text;
  return node;
}
// An SVG drawing that scales down with the page. `label` describes it to screen readers.
export function drawing(width, height, label, cls = '') {
  return svg('svg', {viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': label, class: ('drawing ' + cls).trim()});
}
// Makes a drawn shape behave like a button for mouse and keyboard.
export function clickable(node, label, action) {
  node.setAttribute('tabindex', '0');
  node.setAttribute('role', 'button');
  node.setAttribute('aria-label', label);
  node.classList.add('clickable');
  node.addEventListener('click', action);
  node.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); action(); } });
  return node;
}

export const fixed = (x, places = 2) => (Math.abs(x) < 0.5 / 10 ** places ? 0 : x).toFixed(places);
export const list = xs => '[' + xs.map(x => fixed(x)).join(', ') + ']';
export const percent = p => Math.round(p * 100) + '%';

export function table(head, rows, highlight = -1) {
  const node = el('table', undefined, 'data');
  node.append(add(el('tr'), ...head.map(h => el('th', h))));
  rows.forEach((row, i) => node.append(add(el('tr', undefined, i === highlight ? 'now' : ''), ...row.map(v => el('td', String(v))))));
  return add(el('div', undefined, 'scroll'), node);
}
export function bar(name, share) {
  const fill = el('div', undefined, 'fill');
  fill.style.width = share * 100 + '%';
  return add(el('div', undefined, 'bar'), el('span', name), add(el('div', undefined, 'track'), fill), el('span', (share * 100).toFixed(1) + '%'));
}
export function slider(name, {min = 0, max, step = 1, value}, onChange, show = String) {
  const input = el('input');
  input.type = 'range';
  Object.assign(input, {min, max, step, value});
  const text = el('span', name + ': ' + show(value));
  input.oninput = () => { text.textContent = name + ': ' + show(+input.value); onChange(+input.value); };
  return add(el('label', undefined, 'slide'), text, input);
}
export function textBox(labelText, value, onChange) {
  const input = el('input', undefined, 'sentence-input');
  input.type = 'text';
  input.value = value;
  input.maxLength = 120;
  input.oninput = () => onChange(input.value);
  return add(el('label', undefined, 'slide'), el('span', labelText), input);
}
export function live(cls) {
  const node = el('p', undefined, cls);
  node.setAttribute('aria-live', 'polite');
  return node;
}

export const problem = (...paragraphs) => add(card('The problem'), ...paragraphs.map(p => el('p', p)));
export const analogy = (paragraphs, terms = []) => {
  const box = add(card('An everyday version'), ...paragraphs.map(p => el('p', p)));
  if (terms.length) box.append(glossary(terms));
  return box;
};
export function glossary(terms) {
  const node = el('dl', undefined, 'glossary');
  terms.forEach(([term, meaning]) => add(node, el('dt', term), el('dd', meaning)));
  return node;
}
// `rows` are [title, explanation, optional element].
export function steps(rows, intro) {
  const box = card('Step by step, with real numbers');
  if (intro) box.append(el('p', intro));
  const ol = el('ol', undefined, 'steps');
  rows.forEach(([title, note, content]) => {
    const li = add(el('li'), el('strong', title), el('p', note));
    if (content) li.append(typeof content === 'string' ? el('code', content) : content);
    ol.append(li);
  });
  return add(box, ol);
}
// Shows the real source file, so the lesson can never drift from the code that runs.
export function code(file, notes) {
  const box = card('The same thing in code');
  const pre = el('pre', 'Loading ' + file + '…');
  fetch('chapters/' + file).then(r => { if (!r.ok) throw Error(); return r.text(); })
    .then(text => { pre.textContent = text.trim(); })
    .catch(() => { pre.textContent = 'Could not load ' + file + '. Open the Source files tab to try again.'; });
  const dl = el('dl', undefined, 'glossary');
  notes.forEach(([term, meaning]) => add(dl, add(el('dt'), el('code', term)), el('dd', meaning)));
  return add(box, el('p', 'This is ' + file + ', the file the workbench runs.'), pre, dl);
}
export function confusions(items) {
  const box = card('Easy things to get wrong');
  items.forEach(([q, a]) => box.append(add(el('div', undefined, 'confusion'), el('strong', q), el('p', a))));
  return box;
}
export function recap(points, next, [question, answer]) {
  const ul = add(el('ul'), ...points.map(p => el('li', p)));
  return add(card('Recap'), ul, el('p', next), add(el('details'), el('summary', 'Predict first: ' + question), el('p', answer)));
}
