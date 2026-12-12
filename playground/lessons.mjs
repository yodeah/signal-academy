// Separate lessons, each with its own address (#forward-pass, #kv-cache, …).
import {el, add, num, percent, lineChart, bars, button, quiz} from './chart.mjs';
import {softmax, WIDTH, HIDDEN} from './engine.mjs';
import {moe, distill, reinforcement} from './play.mjs';

const card = (title, ...content) => add(el('section', undefined, 'card'), el('h2', title), ...content);
const p = (...texts) => texts.map(t => el('p', t));
const formula = t => el('p', t, 'formula');
const school = t => add(el('div', undefined, 'school'), el('strong', 'From school'), el('p', t));
const live = () => { const n = el('div', undefined, 'lab'); n.setAttribute('aria-live', 'polite'); return n; };

/* ---------- forward pass ---------- */
function forwardPass(ctx) {
  const {model, query} = ctx();
  const ids = model.prompt(query).ids, t = model.forward(ids), T = ids.length, V = model.vocabulary.length, D = WIDTH, H = HIDDEN;
  // [name, what happens, size of the result, multiplications needed, the newest word's numbers]
  const stops = [
    ['Look up word and position', 'Fetch two stored rows per word and add them. Nothing is multiplied.', `${T} × ${D}`, 0, t.input],
    ['Normalise', 'Turn each row into z-scores.', `${T} × ${D}`, T * D, t.n1],
    ['Make queries, keys, values', 'Three matrix multiplications.', `3 tables of ${T} × ${D}`, 3 * T * D * D, t.q],
    ['Score and share', 'Every query against every key, then softmax.', `${T} × ${T}`, T * T * D, t.shares],
    ['Mix, project, add back', 'Weighted sum of values, one more table, plus the input.', `${T} × ${D}`, T * T * D + T * D * D, t.afterAttention],
    ['Thinking layer', 'Widen, drop negatives, narrow, add back.', `${T} × ${H}, then ${T} × ${D}`, 2 * T * D * H, t.afterForward],
    ['Score every word', 'One last table, then softmax on the newest row.', `${T} × ${V}`, T * D * V, t.logits]
  ];
  const view = live();
  let at = 0;
  function show() {
    const [name, what, shape, , matrix] = stops[at];
    const row = matrix.row(matrix.rows - 1);
    view.replaceChildren(
      add(el('div', undefined, 'track-row'), ...stops.map((s, i) => { const b = button(String(i + 1), () => { at = i; show(); }); b.setAttribute('aria-pressed', i === at); b.setAttribute('aria-label', s[0]); return b; })),
      el('h3', `${at + 1}. ${name}`), el('p', what), el('p', 'Result size: ' + shape, 'note'),
      formula('newest word, first 6 numbers: ' + row.slice(0, 6).map(x => num(x)).join(', ') + (row.length > 6 ? ', …' : '')),
      add(el('div', undefined, 'row'), button('Back', () => { at = Math.max(0, at - 1); show(); }), button('Next step', () => { at = (at + 1) % stops.length; show(); }, 'primary')));
  }
  show();
  const total = stops.reduce((a, s) => a + s[3], 0), most = Math.max(...stops.map(s => s[3]));
  return [
    card('What it is', ...p('A forward pass is one trip through the model, from the words in to the chances out. Every number is worked out once, in a fixed order. Nothing is learned and no weight changes.', 'To write five words, the model makes five forward passes, plus one more to decide to stop.'),
      school('It is a composition of functions: f₇(f₆(… f₁(x))). Each step takes the previous result as its input.'),
      formula('chances = softmax(score(think(attend(tidy(lookup(words))))))')),
    card('Walk one through', el('p', `Your question, “${query}”, is ${T} tokens here.`), view),
    card('Where the work goes', el('p', `${total.toLocaleString('en-US')} multiplications for this one pass.`), add(el('div'), ...stops.map(s => { const fill = el('b'); fill.style.width = s[3] / most * 100 + '%'; return add(el('div', undefined, 'bar'), el('span', s[0]), add(el('i'), fill), el('span', (s[3] / total * 100).toFixed(0) + '%')); })),
      el('p', 'Graphics chips are good at models because these are many independent multiply-and-adds that can run at the same time.')),
    card('Forward and backward', ...p('Using a model needs only forward passes. Training adds a backward pass after each forward pass, to find the slope of the loss for every weight.'),
      quiz('Which happens when you ask a trained model a question?', ['Forward passes only', 'Forward and backward passes'], 0, 'Asking does not change the weights.'))
  ];
}

/* ---------- KV cache ---------- */
const tidy = r => { const mean = r.reduce((a, b) => a + b, 0) / r.length, v = r.reduce((a, x) => a + (x - mean) ** 2, 0) / r.length; return r.map(x => (x - mean) / Math.sqrt(v + 1e-5)); };
const through = (row, m) => Array.from({length: m.cols}, (_, j) => row.reduce((s, x, k) => s + x * m.data[k * m.cols + j], 0));
// The same model, run one word at a time, remembering every earlier key and value.
export function cachedScores(model, ids) {
  const w = model.w, keys = [], values = [];
  let scores;
  ids.forEach((id, i) => {
    const x = w.embed.row(id).map((v, j) => v + w.position.row(i)[j]);
    const n = tidy(x), q = through(n, w.query);
    keys.push(through(n, w.key)); values.push(through(n, w.value));
    const shares = softmax(keys.map(k => k.reduce((s, v, j) => s + v * q[j], 0) / Math.sqrt(WIDTH)));
    const blend = values[0].map((_, j) => shares.reduce((s, a, t) => s + a * values[t][j], 0));
    const after = through(blend, w.mixOut).map((v, j) => v + x[j]);
    const hidden = through(tidy(after), w.up).map((v, j) => Math.max(0, v + w.upBias.data[j]));
    const down = through(hidden, w.down).map((v, j) => v + w.downBias.data[j] + after[j]);
    scores = through(tidy(down), w.output);
  });
  return scores;
}
function kvCache(ctx) {
  const {model, query} = ctx();
  const result = model.answer(query);
  const all = [...result.ids, ...result.steps.map(s => s.next)].slice(0, 12).map(i => model.vocabulary[i]);
  const start = Math.min(result.ids.length, all.length);
  const view = live();
  let length = start, cached = true;
  // Keys and values computed to write up to `n` words, one new word at a time.
  const work = (n, reuse) => Array.from({length: n - start + 1}, (_, i) => reuse ? (i ? 1 : start) : start + i).reduce((a, b) => a + b, 0);
  function show() {
    const fresh = i => !cached || length === start || i === length - 1;
    const series = [false, true].map(reuse => ({name: reuse ? 'cache' : 'no cache', points: Array.from({length: all.length - start + 1}, (_, i) => [i, work(start + i, reuse)])}));
    view.replaceChildren(
      add(el('div', undefined, 'row'), button(cached ? 'Cache: ON' : 'Cache: OFF', () => { cached = !cached; show(); })),
      add(el('div', undefined, 'row'), ...all.slice(0, length).map((w, i) => el('span', `${w}\n${fresh(i) ? 'compute' : 'reuse'}`, 'slot ' + (fresh(i) ? 'fresh' : 'kept')))),
      add(el('div', undefined, 'row'), button('Write next word', () => { length++; show(); }, 'primary'), button('Start again', () => { length = start; show(); })),
      el('p', `Key–value pairs computed so far: ${work(length, cached)}. Without a cache: ${work(length, false)}.`),
      lineChart({series, x: [0, Math.max(1, all.length - start)], y: [0, work(all.length, false)], xLabel: 'new words', yLabel: 'pairs computed', marker: [length - start, work(length, cached)]}));
    view.querySelectorAll('button')[1].disabled = length >= all.length;
  }
  show();
  const proof = live();
  const check = button('Run it both ways', () => {
    const ids = [...result.ids], full = model.forward(ids).logits.row(ids.length - 1), fast = cachedScores(model, ids);
    const gap = Math.max(...full.map((x, i) => Math.abs(x - fast[i])));
    proof.replaceChildren(formula(`full pass top score:   ${num(Math.max(...full), 4)}\ncached pass top score: ${num(Math.max(...fast), 4)}\nlargest difference:    ${gap.toExponential(1)}`), el('p', gap < 1e-6 ? 'The same answer. Only rounding differs, if anything.' : 'They differ: something is wrong.'));
  }, 'primary');
  return [
    card('The waste', ...p('A model writes one word per forward pass. A plain forward pass redoes the keys and values of every earlier word, every time.', 'Those never change: a word only looks backwards, so later words cannot affect it. So keep them. That store is the KV (key–value) cache.'),
      school('It is like keeping the running total when adding a list, instead of starting from the first number after each new one.')),
    card('Watch the saving', view, formula('no cache: n + (n+1) + … + m   grows like m²\nwith cache: n + 1 + … + 1       grows like m')),
    card('Is the answer really the same?', el('p', 'This runs your trained model the normal way, and again one word at a time with a cache.'), add(el('div', undefined, 'row'), check), proof),
    card('The price', ...p('The cache uses memory: every layer stores a key and a value for every token. Long conversations with large models can need gigabytes, so people shrink it by sharing keys between heads, storing fewer bits, or forgetting old parts.', 'The cache saves recomputing old keys and values. The new word’s query still has to be compared with every cached key.'),
      quiz('Why is it safe to reuse an old key?', ['Later words cannot change it', 'Keys are all equal'], 0, 'The causal mask means information only flows forward.'))
  ];
}

const extra = (title, ...content) => card(title, ...content);
export const LESSONS = {
  'forward-pass': {title: 'The forward pass', blurb: 'One trip from words to chances.', build: forwardPass},
  'kv-cache': {title: 'The KV cache', blurb: 'Why the second word comes faster than the first.', build: kvCache},
  'moe': {title: 'Mixture of experts', blurb: 'Many experts, only a few awake.', build: ctx => [
    extra('The problem', ...p('A bigger thinking layer stores more knowledge, but every token pays for all of it. Mixture of experts lets the model grow without the work per token growing as fast.'), school('A weighted average, where most of the weights are set to zero.'), formula('output = Σ over chosen experts of gateᵢ × expertᵢ(x)')), moe()]},
  'distillation': {title: 'Distillation', blurb: 'A small model learns from a big one.', build: ctx => {
    const d = distill(ctx); d.refresh();
    return [extra('The idea', ...p('Large models are expensive to run. If a small model can copy the large one’s behaviour, you get most of the quality for much less cost.'), school('The gap the student shrinks is a sum of p × ln(p ÷ q): how far one probability distribution q is from another p.'), formula('gap = Σ pᵢ ln(pᵢ ÷ qᵢ)   p = teacher, q = student')), d.node];
  }},
  'rl': {title: 'Reinforcement learning', blurb: 'Learning from rewards instead of examples.', build: ctx => [
    extra('The idea', ...p('A model trained only to copy text will copy bad answers as readily as good ones. A reward says which answers we actually want.'), school('Expected value: average the reward over the model’s chances. Training moves the chances to raise that average.'), formula('goal: make  E[reward] = Σ p(reply) × reward(reply)  large')), reinforcement()]}
};
