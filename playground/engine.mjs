// A complete, tiny transformer language model with training. No libraries.
// Every table of numbers is a Mat; each operation remembers how to pass blame backwards.

export class Mat {
  constructor(rows, cols, data) {
    this.rows = rows; this.cols = cols;
    this.data = data || new Float64Array(rows * cols);
    this.grad = new Float64Array(rows * cols);
  }
  row(i) { return Array.from(this.data.subarray(i * this.cols, (i + 1) * this.cols)); }
}

// The list of backward steps for the current example. null means "not training".
let tape = null;
const out = (rows, cols, backward) => { const m = new Mat(rows, cols); if (tape) tape.push(() => backward(m)); return m; };

function matmul(a, b) {
  const m = out(a.rows, b.cols, m => {
    for (let i = 0; i < a.rows; i++) for (let k = 0; k < a.cols; k++) {
      let g = 0;
      for (let j = 0; j < b.cols; j++) {
        g += m.grad[i * b.cols + j] * b.data[k * b.cols + j];
        b.grad[k * b.cols + j] += a.data[i * a.cols + k] * m.grad[i * b.cols + j];
      }
      a.grad[i * a.cols + k] += g;
    }
  });
  for (let i = 0; i < a.rows; i++) for (let k = 0; k < a.cols; k++) {
    const x = a.data[i * a.cols + k];
    if (x) for (let j = 0; j < b.cols; j++) m.data[i * b.cols + j] += x * b.data[k * b.cols + j];
  }
  return m;
}
function add(a, b) {   // b may be a single row, added to every row of a
  const at = i => b.rows === 1 ? i % b.cols : i;
  const m = out(a.rows, a.cols, m => m.grad.forEach((g, i) => { a.grad[i] += g; b.grad[at(i)] += g; }));
  a.data.forEach((x, i) => m.data[i] = x + b.data[at(i)]);
  return m;
}
function pick(table, ids) {   // look up one row per id
  const n = table.cols;
  const m = out(ids.length, n, m => ids.forEach((id, i) => { for (let j = 0; j < n; j++) table.grad[id * n + j] += m.grad[i * n + j]; }));
  ids.forEach((id, i) => m.data.set(table.data.subarray(id * n, (id + 1) * n), i * n));
  return m;
}
function relu(a) {
  const m = out(a.rows, a.cols, m => m.grad.forEach((g, i) => { if (a.data[i] > 0) a.grad[i] += g; }));
  a.data.forEach((x, i) => m.data[i] = x > 0 ? x : 0);
  return m;
}
function normalize(a) {   // each row: average 0, spread 1
  const n = a.cols, scale = new Float64Array(a.rows);
  const m = out(a.rows, n, m => {
    for (let i = 0; i < a.rows; i++) {
      let gm = 0, gy = 0;
      for (let j = 0; j < n; j++) { gm += m.grad[i * n + j]; gy += m.grad[i * n + j] * m.data[i * n + j]; }
      for (let j = 0; j < n; j++) a.grad[i * n + j] += scale[i] * (m.grad[i * n + j] - gm / n - m.data[i * n + j] * gy / n);
    }
  });
  for (let i = 0; i < a.rows; i++) {
    let mean = 0, variance = 0;
    for (let j = 0; j < n; j++) mean += a.data[i * n + j] / n;
    for (let j = 0; j < n; j++) variance += (a.data[i * n + j] - mean) ** 2 / n;
    scale[i] = 1 / Math.sqrt(variance + 1e-5);
    for (let j = 0; j < n; j++) m.data[i * n + j] = (a.data[i * n + j] - mean) * scale[i];
  }
  return m;
}
function transpose(a) {
  const m = out(a.cols, a.rows, m => { for (let i = 0; i < a.rows; i++) for (let j = 0; j < a.cols; j++) a.grad[i * a.cols + j] += m.grad[j * a.rows + i]; });
  for (let i = 0; i < a.rows; i++) for (let j = 0; j < a.cols; j++) m.data[j * a.rows + i] = a.data[i * a.cols + j];
  return m;
}
function times(a, k) {
  const m = out(a.rows, a.cols, m => m.grad.forEach((g, i) => a.grad[i] += g * k));
  a.data.forEach((x, i) => m.data[i] = x * k);
  return m;
}
export function softmax(scores) {
  const peak = Math.max(...scores), e = scores.map(s => Math.exp(s - peak)), total = e.reduce((a, b) => a + b, 0);
  return e.map(x => x / total);
}
function causalSoftmax(a) {   // row i may only use columns 0..i
  const n = a.cols;
  const m = out(a.rows, n, m => {
    for (let i = 0; i < a.rows; i++) {
      let mean = 0;
      for (let j = 0; j <= i; j++) mean += m.data[i * n + j] * m.grad[i * n + j];
      for (let j = 0; j <= i; j++) a.grad[i * n + j] += m.data[i * n + j] * (m.grad[i * n + j] - mean);
    }
  });
  for (let i = 0; i < a.rows; i++) softmax(a.row(i).slice(0, i + 1)).forEach((p, j) => m.data[i * n + j] = p);
  return m;
}

export function words(text) {
  return text.toLowerCase().match(/[\p{L}\p{N}]+|[^\s\p{L}\p{N}]/gu) || [];
}
export const START = '<start>', END = '<end>';
export const WIDTH = 32, HIDDEN = 64, MAXLEN = 24;

// "question ? answer" lines become token lists.
export function parse(corpus) {
  return corpus.split('\n').map(line => line.trim()).filter(line => line.includes('?')).map(line => {
    const tokens = words(line), mark = tokens.indexOf('?');
    return {question: tokens.slice(0, mark + 1), answer: tokens.slice(mark + 1)};
  }).filter(p => p.answer.length && p.question.length + p.answer.length + 2 <= MAXLEN);
}

export class Model {
  constructor(corpus, seed = 7) {
    this.pairs = parse(corpus);
    if (!this.pairs.length) throw Error('Add at least one line shaped like: question ? answer');
    this.vocabulary = [...new Set([START, END, ...this.pairs.flatMap(p => [...p.question, ...p.answer])])];
    this.lookup = new Map(this.vocabulary.map((w, i) => [w, i]));
    let state = seed >>> 0;
    this.random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32;
    const make = (rows, cols, size) => { const m = new Mat(rows, cols); m.data.forEach((_, i) => m.data[i] = (this.random() * 2 - 1) * size); return m; };
    const V = this.vocabulary.length, D = WIDTH, H = HIDDEN;
    this.w = {
      embed: make(V, D, 0.5), position: make(MAXLEN, D, 0.5),
      query: make(D, D, 0.18), key: make(D, D, 0.18), value: make(D, D, 0.18), mixOut: make(D, D, 0.18),
      up: make(D, H, 0.18), upBias: make(1, H, 0), down: make(H, D, 0.12), downBias: make(1, D, 0),
      output: make(D, V, 0.18)
    };
    this.momentum = Object.values(this.w).map(m => [new Float64Array(m.data.length), new Float64Array(m.data.length)]);
    this.steps = 0; this.epochs = 0; this.order = []; this.history = [];
    this.examples = this.pairs.map(p => [START, ...p.question, ...p.answer, END].map(w => this.lookup.get(w)));
  }
  get size() { return Object.values(this.w).reduce((n, m) => n + m.data.length, 0); }

  // The whole model. Returns every table made on the way, so the page can show them.
  // `off` switches parts off, to see what each one is for.
  forward(ids, off = {}) {
    const blank = () => new Mat(ids.length, WIDTH);
    const w = this.w;
    const word = pick(w.embed, ids);
    const place = off.position ? blank() : pick(w.position, ids.map((_, i) => i));
    const input = add(word, place);
    const n1 = normalize(input);
    const q = matmul(n1, w.query), k = matmul(n1, w.key), v = matmul(n1, w.value);
    const scores = times(matmul(q, transpose(k)), 1 / Math.sqrt(WIDTH));
    const shares = causalSoftmax(scores);
    const blend = matmul(shares, v);
    const attention = off.attention ? blank() : matmul(blend, w.mixOut);
    const afterAttention = add(input, attention);
    const n2 = normalize(afterAttention);
    const hidden = relu(add(matmul(n2, w.up), w.upBias));
    const forwardOut = off.forward ? blank() : add(matmul(hidden, w.down), w.downBias);
    const afterForward = add(afterAttention, forwardOut);
    const final = normalize(afterForward);
    const logits = matmul(final, w.output);
    return {ids, word, place, input, n1, q, k, v, scores, shares, blend, attention, afterAttention, n2, hidden, forwardOut, afterForward, final, logits};
  }

  // Practise on one example: guess every next token, then nudge every weight (the Adam method).
  step(ids, rate = 0.006) {
    tape = [];
    const inputs = ids.slice(0, -1), targets = ids.slice(1);
    const {logits} = this.forward(inputs);
    let loss = 0;
    targets.forEach((target, i) => {
      const p = softmax(logits.row(i));
      loss -= Math.log(p[target] + 1e-12) / targets.length;
      p.forEach((x, j) => logits.grad[i * logits.cols + j] = (x - (j === target)) / targets.length);
    });
    for (let i = tape.length - 1; i >= 0; i--) tape[i]();
    tape = null;
    this.steps++;
    const c1 = 1 - 0.9 ** this.steps, c2 = 1 - 0.99 ** this.steps;
    Object.values(this.w).forEach((m, n) => {
      const [first, second] = this.momentum[n];
      for (let i = 0; i < m.data.length; i++) {
        const g = m.grad[i];
        first[i] = 0.9 * first[i] + 0.1 * g;
        second[i] = 0.99 * second[i] + 0.01 * g * g;
        m.data[i] -= rate * (first[i] / c1) / (Math.sqrt(second[i] / c2) + 1e-8);
        m.grad[i] = 0;
      }
    });
    return loss;
  }

  // Train until `milliseconds` have passed or `target` rounds through all examples are done.
  train(target, milliseconds = Infinity, until = target) {
    const stop = Date.now() + milliseconds;
    while (this.epochs < Math.min(target, until) && Date.now() < stop) {
      if (!this.order.length) {
        this.order = this.examples.map((_, i) => i);
        for (let i = this.order.length - 1; i > 0; i--) { const j = Math.floor(this.random() * (i + 1)); [this.order[i], this.order[j]] = [this.order[j], this.order[i]]; }
        this.total = 0;
      }
      // Big nudges at first, smaller ones later, plus a slight pull of every weight towards zero.
      const rate = 0.004 * Math.max(0.15, 1 - this.epochs / target);
      this.total += this.step(this.examples[this.order.pop()], rate);
      for (const m of Object.values(this.w)) for (let i = 0; i < m.data.length; i++) m.data[i] *= 1 - rate * 0.03;
      if (!this.order.length) { this.epochs++; this.history.push(this.total / this.examples.length); }
    }
    return this.epochs >= target;
  }

  // Turn typed text into the token list the model starts from.
  prompt(text) {
    let tokens = words(text);
    const mark = tokens.indexOf('?');
    if (mark >= 0) tokens = tokens.slice(0, mark);
    const unknown = tokens.filter(t => !this.lookup.has(t));
    const known = tokens.filter(t => this.lookup.has(t)).slice(0, MAXLEN - 12);
    return {known, unknown, ids: [START, ...known, ...(this.lookup.has('?') ? ['?'] : [])].map(t => this.lookup.get(t))};
  }

  // One pass through the model for each new token.
  answer(text, temperature = 0, random = Math.random, off = {}) {
    const start = this.prompt(text);
    const ids = [...start.ids], steps = [];
    while (ids.length < MAXLEN && steps.length < 14) {
      const trace = this.forward([...ids], off);
      const logits = trace.logits.row(ids.length - 1);
      logits[this.lookup.get(START)] = -1e9;
      const chances = temperature > 0 ? softmax(logits.map(x => x / temperature)) : softmax(logits);
      let next = chances.indexOf(Math.max(...chances));
      if (temperature > 0) { let dart = random(); next = chances.findIndex(p => (dart -= p) < 0); if (next < 0) next = chances.length - 1; }
      steps.push({trace, chances, next});
      if (this.vocabulary[next] === END) break;
      ids.push(next);
    }
    return {...start, steps, text: ids.slice(start.ids.length).map(i => this.vocabulary[i]).join(' ').replace(/ ([.,!?])/g, '$1')};
  }
}
