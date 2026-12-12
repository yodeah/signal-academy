import {Model, words, WIDTH, START} from './engine.mjs';
import {lineChart} from './chart.mjs';
import {corpus, unseen} from './data.mjs';
import {bubble, TOPICS} from './learn.mjs';
import {LESSONS} from './lessons.mjs';
import {MILESTONES, guessGame, breakIt, timeMachine, wordMap} from './play.mjs';

const $ = id => document.getElementById(id);
const el = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined) n.textContent = text; if (cls) n.className = cls; return n; };
const add = (parent, ...children) => { parent.append(...children); return parent; };
const num = x => (Math.abs(x) < 0.005 ? 0 : x).toFixed(2);
const percent = p => (p * 100).toFixed(p < 0.095 ? 1 : 0) + '%';
const ROUNDS = 100;

let model = new Model(corpus), result, selected = 0, training = 0, heatmaps = [], lessonsText = corpus;
const context = () => ({model, corpus: lessonsText, query: $('query').value});
// Which explanations belong to which step.
const HELP = {3: ['tokens'], 4: ['vectors', 'position'], 5: ['normalize'], 6: ['qkv', 'matrix'], 7: ['softmax'], 8: ['residual'], 9: ['relu'], 10: ['weights'], 11: ['temperature']};

/* ---------- drawing ---------- */
const colour = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
function sizeCanvas(canvas, height) {
  const width = canvas.clientWidth || 300, ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio; canvas.height = height * ratio; canvas.style.height = height + 'px';
  const g = canvas.getContext('2d'); g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, width, height);
  return [g, width];
}
function drawLoss() {
  const h = model.history, top = Math.max(1, Math.ceil(Math.max(0, ...h)));
  $('loss').replaceChildren(lineChart({series: [{name: 'loss', points: h.map((v, i) => [i + 1, v])}], x: [0, ROUNDS], y: [0, top], xLabel: 'pass', yLabel: h.length ? 'loss ' + h.at(-1).toFixed(2) : 'loss (no training yet)'}));
}

// A table of numbers as coloured squares. Tap a square to read it.
function heat(title, matrix, labels, explain) {
  const box = el('div'), canvas = el('canvas'), read = el('p', 'Tap a square to read its number.', 'read');
  const LEFT = 76, ROW = 22;
  const limit = Math.max(1e-9, ...matrix.data.map(Math.abs));
  let chosen = null;
  function draw() {
    const [g, width] = sizeCanvas(canvas, matrix.rows * ROW);
    const cell = (width - LEFT) / matrix.cols;
    g.font = '12px ' + colour('--mono'); g.textBaseline = 'middle';
    for (let i = 0; i < matrix.rows; i++) {
      g.globalAlpha = 1; g.fillStyle = colour('--ink');
      if (i === matrix.rows - 1) { g.fillStyle = colour('--mark'); g.fillRect(0, i * ROW, LEFT - 4, ROW - 1); g.fillStyle = colour('--ink'); }
      g.fillText(labels[i].slice(0, 9), 3, i * ROW + ROW / 2);
      for (let j = 0; j < matrix.cols; j++) {
        const x = matrix.data[i * matrix.cols + j];
        g.globalAlpha = 1; g.fillStyle = colour('--line'); g.fillRect(LEFT + j * cell, i * ROW, Math.max(1, cell - 1), ROW - 2);
        g.globalAlpha = Math.min(1, Math.abs(x) / limit); g.fillStyle = colour(x >= 0 ? '--pos' : '--neg');
        g.fillRect(LEFT + j * cell, i * ROW, Math.max(1, cell - 1), ROW - 2);
      }
    }
    g.globalAlpha = 1;
    if (chosen) { g.strokeStyle = colour('--ink'); g.lineWidth = 2; g.strokeRect(LEFT + chosen[1] * cell, chosen[0] * ROW, Math.max(2, cell - 1), ROW - 2); }
  }
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `${title}: ${matrix.rows} rows of ${matrix.cols} numbers`);
  canvas.onclick = event => {
    const r = canvas.getBoundingClientRect(), cell = (r.width - LEFT) / matrix.cols;
    const i = Math.floor((event.clientY - r.top) / ROW), j = Math.max(0, Math.floor((event.clientX - r.left - LEFT) / cell));
    if (i < 0 || i >= matrix.rows || j >= matrix.cols) return;
    chosen = [i, j]; draw();
    read.textContent = `${labels[i]}, number ${j + 1} of ${matrix.cols} = ${num(matrix.data[i * matrix.cols + j])}` + (explain ? '. ' + explain(i, j) : '');
  };
  heatmaps.push(draw);
  return add(box, el('h3', title), el('div', `${matrix.rows} words × ${matrix.cols} numbers`, 'shape'), canvas, read);
}

/* ---------- explanations for single squares ---------- */
const at = (m, i, j) => m.data[i * m.cols + j];
const sumOf = (a, b) => (i, j) => `${num(at(a, i, j))} + ${num(at(b, i, j))}`;
// One square of (table × weights): a long multiply-and-add. Show its biggest terms.
function product(a, weights, bias) {
  return (i, j) => {
    const terms = Array.from({length: a.cols}, (_, k) => [at(a, i, k), at(weights, k, j)]).sort((x, y) => Math.abs(y[0] * y[1]) - Math.abs(x[0] * x[1]));
    return `It is ${a.cols} multiplications added up${bias ? ', plus ' + num(bias.data[j]) : ''}. The biggest: ` + terms.slice(0, 3).map(([x, w]) => `${num(x)}×${num(w)}`).join(', ') + '.';
  };
}
const rowStats = before => i => {
  const r = before.row(i), mean = r.reduce((a, b) => a + b, 0) / r.length;
  const spread = Math.sqrt(r.reduce((a, x) => a + (x - mean) ** 2, 0) / r.length);
  return `(value − row average ${num(mean)}) ÷ row spread ${num(spread)}`;
};

/* ---------- the pipeline ---------- */
function stage(n, title, why, ...content) {
  const heading = add(el('h2'), el('span', n), document.createTextNode(title));
  return add(el('section', undefined, 'card stage'), heading, el('p', why, 'why'), add(el('div', undefined, 'row'), ...HELP[n].map(id => bubble(id, context))), ...content);
}
function bars(items, chosen, onPick) {
  return add(el('div'), ...items.map(([name, p], i) => {
    const b = el(onPick ? 'button' : 'div', undefined, 'bar' + (i === chosen ? ' chosen' : ''));
    const fill = el('b'); fill.style.width = p * 100 + '%';
    if (onPick) { b.type = 'button'; b.onclick = () => onPick(i); }
    return add(b, el('span', name), add(el('i'), fill), el('span', percent(p)));
  }));
}

function attentionStage(t, labels) {
  const last = labels.length - 1;
  const list = el('div'), working = el('p', undefined, 'read');
  function show(j) {
    const terms = Array.from({length: WIDTH}, (_, d) => at(t.q, last, d) * at(t.k, j, d));
    const total = terms.reduce((a, b) => a + b, 0);
    working.textContent = `“${labels[last]}” looking at “${labels[j]}”: add 32 products of query × key = ${num(total)}. Divide by √32 = ${num(at(t.scores, last, j))}. Softmax over all visible scores gives ${percent(at(t.shares, last, j))}.`;
    list.replaceChildren(bars(labels.map((w, i) => [`${i} · ${w}`, at(t.shares, last, i)]), j, show));
  }
  const best = labels.map((_, j) => at(t.shares, last, j)).reduce((b, p, j, all) => p > all[b] ? j : b, 0);
  show(best);
  return stage('7', 'Decide where to look', `The newest word, “${labels[last]}”, compares its query with every key so far. A better match gets a bigger share. Tap a bar for the sum.`,
    list, working, heat('Every word’s shares (rows look at columns)', t.shares, labels, (i, j) => j > i ? 'This is a future word, so it is blocked.' : `“${labels[i]}” takes ${percent(at(t.shares, i, j))} from “${labels[j]}”.`));
}

function renderPipeline() {
  heatmaps = [];
  const step = result.steps[selected], t = step.trace, w = model.w;
  const labels = t.ids.map(i => model.vocabulary[i]);
  const last = labels.length - 1, picked = model.vocabulary[step.next];
  const logits = t.logits.row(last);
  const top = step.chances.map((p, i) => [model.vocabulary[i], p, logits[i], i]).sort((a, b) => b[1] - a[1]).slice(0, 8);
  if (!top.some(r => r[3] === step.next)) top[7] = [picked, step.chances[step.next], logits[step.next], step.next];
  const temperature = +$('temperature').value;
  const chips = add(el('div', undefined, 'row'), ...t.ids.map((id, i) => add(el('span', undefined, 'tok'), document.createTextNode(labels[i]), el('small', 'ID ' + id))));
  const tableHead = add(el('tr'), ...['word', 'raw score', 'chance'].map(h => el('th', h)));
  const scoreTable = add(el('table'), tableHead, ...top.map(r => add(el('tr'), el('td', r[0]), el('td', num(r[2])), el('td', percent(r[1])))));
  const down = () => el('div', '↓', 'down');
  const zeroes = Math.round(t.hidden.data.filter(x => x === 0).length / t.hidden.data.length * 100);
  const stages = [
    stage('3', 'Cut into words, look up IDs', `To guess the next word it reads everything so far. ${START} marks the beginning.`, chips),
    stage('4', 'Swap each ID for 32 numbers', 'Each word has a learned list of numbers, and so does each position. Adding them gives “this word, here”. Amber is positive, teal is negative.',
      heat('Word numbers', t.word, labels), heat('Position numbers', t.place, labels.map((_, i) => 'pos ' + i)), heat('Added together', t.input, labels, sumOf(t.word, t.place))),
    stage('5', 'Tidy the numbers', 'Each row is shifted to average 0 and rescaled, so no value grows out of hand.', heat('Normalized', t.n1, labels, rowStats(t.input))),
    stage('6', 'Make a query, a key and a value', 'Three learned tables turn each row into: what am I looking for (query), what do I offer (key), and what I pass on (value). Each is a matrix multiplication.',
      heat('Query', t.q, labels, product(t.n1, w.query)), heat('Key', t.k, labels, product(t.n1, w.key)), heat('Value', t.v, labels, product(t.n1, w.value))),
    attentionStage(t, labels),
    stage('8', 'Collect what it looked at', 'Mix the values using those shares, pass the mix through one more table, then add it to what each word already had.',
      heat('Mix of values', t.blend, labels, product(t.shares, t.v)), heat('After the mixing table', t.attention, labels, product(t.blend, w.mixOut)), heat('Added to the input', t.afterAttention, labels, sumOf(t.input, t.attention))),
    stage('9', 'Think about each word', `Each row goes through two more tables. In between, every negative number becomes 0 (${zeroes}% of them here). This lets it combine clues, such as “color” and “boat”.`,
      heat('Tidied again', t.n2, labels, rowStats(t.afterAttention)), heat('Widened to 64, negatives removed', t.hidden, labels), heat('Back to 32', t.forwardOut, labels, product(t.hidden, w.down, w.downBias)), heat('Added on', t.afterForward, labels, sumOf(t.afterAttention, t.forwardOut))),
    stage('10', 'Score every word it knows', `A final table turns the last row into one score for each of its ${model.vocabulary.length} words. Softmax turns scores into chances.`,
      heat('Final numbers', t.final, labels, rowStats(t.afterForward)), add(el('div', undefined, 'scroll'), scoreTable)),
    stage('11', 'Pick one', temperature > 0 ? `At temperature ${temperature} it throws a weighted dart, so a less likely word can win.` : 'At temperature 0 it takes the biggest chance.',
      bars(top.map(r => [r[0], r[1]]), top.findIndex(r => r[3] === step.next)),
      el('p', picked === '<end>' ? 'It picked <end>, which means the answer is finished.' : `It picked “${picked}”. That word is added to the text, and everything above runs again for the next one.`))
  ];
  $('pipeline').replaceChildren(...stages.flatMap((s, i) => i ? [down(), s] : [s]));
  heatmaps.forEach(draw => draw());

  [...$('answer-steps').children].forEach((b, i) => b.setAttribute('aria-pressed', i === selected));
  $('where').textContent = `Word ${selected + 1} of ${result.steps.length}: ${picked === '<end>' ? 'stop' : '“' + picked + '”'}`;
  $('prev').disabled = selected === 0; $('next').disabled = selected === result.steps.length - 1;
  renderCounting(labels[last], picked);
}

function renderCounting(previous, picked) {
  const counts = new Map();
  for (const ids of model.examples) ids.slice(1).forEach((id, i) => {
    if (model.vocabulary[ids[i]] === previous) counts.set(model.vocabulary[id], (counts.get(model.vocabulary[id]) || 0) + 1);
  });
  const total = [...counts.values()].reduce((a, b) => a + b, 0);
  const rows = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([w, n]) => [w, n / total]);
  $('counting').replaceChildren(el('p', total ? `After “${previous}”, counting would guess:` : `It never saw anything after “${previous}”.`), bars(rows, rows.findIndex(r => r[0] === picked)));
}

/* ---------- asking ---------- */
function ask() {
  result = model.answer($('query').value, +$('temperature').value);
  selected = 0;
  $('answer').textContent = !result.known.length ? 'It has no words to go on. Try one of the suggested questions.' : result.text || '(it stopped without saying anything)';
  $('unknown').hidden = !result.unknown.length;
  $('unknown').textContent = `It has never seen ${[...new Set(result.unknown)].slice(0, 6).map(w => '“' + w + '”').join(', ')}, so it ignores ${new Set(result.unknown).size > 1 ? 'them' : 'it'}. Its answer may be nonsense.`;
  $('answer-steps').replaceChildren(...result.steps.map((s, i) => {
    const b = el('button', model.vocabulary[s.next] === '<end>' ? 'stop' : model.vocabulary[s.next], 'tok');
    b.type = 'button'; b.onclick = () => { selected = i; renderPipeline(); };
    return b;
  }));
  renderPipeline();
}

function renderExam() {
  const rows = unseen.map(([q, a]) => { const said = model.answer(q).text; return [q, said, words(said).join(' ') === words(a).join(' ')]; });
  const known = model.pairs.filter(p => words(model.answer(p.question.join(' ')).text).join(' ') === p.answer.join(' ')).length;
  $('score').textContent = `Lessons it studied: ${known} of ${model.pairs.length} right. New wordings: ${rows.filter(r => r[2]).length} of ${rows.length} right.`;
  $('exam').replaceChildren(add(el('tr'), ...['question', 'it said', ''].map(h => el('th', h))), ...rows.map(([q, said, ok]) => add(el('tr'), el('td', q), el('td', said), el('td', ok ? '✓' : '✗'))));
}

/* ---------- training ---------- */
function train() {
  const run = ++training;
  $('retrain').disabled = true;
  machine.clear();
  const milestones = [...MILESTONES];
  const snapshot = () => {
    const logLoss = model.history.at(-1) ?? Math.log(model.vocabulary.length);
    machine.record({epoch: milestones.shift(), loss: logLoss, query: $('query').value, text: model.answer($('query').value).text});
  };
  snapshot();
  (function slice() {
    if (run !== training) return;
    model.train(ROUNDS, 40, milestones[0]);
    const reached = model.epochs >= milestones[0];
    if (reached) snapshot();
    drawLoss();
    const done = model.epochs >= ROUNDS;
    $('train-say').textContent = done ? `Finished: ${ROUNDS} passes over ${model.pairs.length} lessons.` : `Learning… pass ${model.epochs} of ${ROUNDS}. It currently answers: “${model.answer($('query').value).text}”`;
    if (done) { $('retrain').disabled = false; $('retrain').textContent = 'Train again from scratch'; ask(); renderExam(); refreshPlay(); return; }
    setTimeout(slice, 0);
  })();
}
function reset(text) {
  model = new Model(text);
  lessonsText = text;
  training++;
  $('weights').textContent = model.size.toLocaleString('en-US');
}

$('corpus').value = corpus;
// The course is only next door when this page is served as part of the whole site.
$('course-link').hidden = !location.pathname.includes('/playground/');
for (const q of ['what does the robot carry ?', 'where did the bell ring ?', 'what is attention ?', 'who woke up ?', 'hello']) {
  const b = el('button', q); b.type = 'button'; b.onclick = () => { $('query').value = q; ask(); }; $('suggestions').append(b);
}
$('ask').onsubmit = e => { e.preventDefault(); ask(); $('answer').scrollIntoView({block: 'nearest'}); };
$('ask').addEventListener('submit', () => cards.broken.refresh());
$('temperature').oninput = () => { $('temperature-value').textContent = $('temperature').value; ask(); };
$('prev').onclick = () => { selected--; renderPipeline(); };
$('next').onclick = () => { selected++; renderPipeline(); };
$('untrain').onclick = () => {
  reset($('corpus').value); drawLoss(); ask(); renderExam(); machine.clear(); refreshPlay();
  $('train-say').textContent = 'It has forgotten everything. Its weights are random, so ask now and you get nonsense.';
  $('retrain').disabled = false; $('retrain').textContent = 'Train it';
};
$('retrain').onclick = () => { reset($('corpus').value); train(); };
$('apply').onclick = () => {
  try { reset($('corpus').value); } catch (error) { $('corpus-error').hidden = false; $('corpus-error').textContent = error.message; return; }
  $('corpus-error').hidden = true; train(); $('train-title').scrollIntoView();
};
let width = 0;
new ResizeObserver(() => { const w = document.querySelector('main').clientWidth; if (w !== width) { width = w; heatmaps.forEach(d => d()); } }).observe(document.querySelector('main'));
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { heatmaps.forEach(d => d()); });
new MutationObserver(() => { heatmaps.forEach(d => d()); }).observe(document.documentElement, {attributes: true, attributeFilter: ['data-theme']});

const machine = timeMachine();
const cards = {guess: guessGame(context), broken: breakIt(context), map: wordMap(context)};
$('play').replaceChildren(cards.guess.node, cards.broken.node, machine.node, cards.map.node);
// The main page and each lesson are two views of one document, chosen by the #name in the address.
function route() {
  const lesson = LESSONS[location.hash.slice(1)];
  $('home').hidden = $('stepper').hidden = !!lesson;
  $('lesson').hidden = !lesson;
  if ($('info').open) $('info').close();
  if (lesson) {
    const back = () => { const a = el('a', '← Back to the model'); a.href = '#model'; return add(el('p'), a); };
    $('lesson').replaceChildren(back(), el('h1', lesson.title), ...lesson.build(context), back());
  } else { drawLoss(); heatmaps.forEach(d => d()); }
  scrollTo(0, 0);
}
for (const [id, lesson] of Object.entries(LESSONS)) {
  const a = el('a', undefined, 'lesson-link'); a.href = '#' + id;
  $('lessons').append(add(a, el('strong', lesson.title), el('span', lesson.blurb)));
}
addEventListener('hashchange', route);
$('topics').replaceChildren(...Object.keys(TOPICS).map(id => bubble(id, context)));
document.querySelectorAll('[data-help]').forEach(n => n.replaceChildren(...n.dataset.help.split(' ').map(id => bubble(id, context))));
function refreshPlay() { for (const c of Object.values(cards)) c.refresh(); if (!$('lesson').hidden) route(); }
$('info-close').onclick = () => $('info').close();
$('info').onclick = e => { if (e.target === $('info')) $('info').close(); };

reset(corpus);
ask();
train();
route();
