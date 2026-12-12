// The info bubbles. Each topic: plain words, a link to school maths, the formula, a toy, a question.
import {el, add, svg, num, percent, lineChart, sample, bars, slider, button, quiz} from './chart.mjs';
import {softmax, WIDTH} from './engine.mjs';

const out = () => { const n = el('div'); n.setAttribute('aria-live', 'polite'); return n; };
const line = text => el('p', text, 'formula');

// A lab is a function that returns an element. Sliders redraw only their own output.
function live(controls, draw) {
  const view = out(), redraw = () => view.replaceChildren(...draw());
  const box = add(el('div', undefined, 'lab'), ...controls(redraw), view);
  redraw();
  return box;
}

const dotLab = () => {
  let angle = 45;
  return live(redraw => [slider('Angle between the arrows (degrees)', 0, 180, 5, angle, v => { angle = v; redraw(); })], () => {
    const rad = angle * Math.PI / 180, a = [1, 0], b = [Math.cos(rad), Math.sin(rad)];
    const art = svg('svg', {viewBox: '0 0 300 170', class: 'chart', role: 'img', 'aria-label': 'Two arrows of length 1'});
    art.append(svg('line', {x1: 150, y1: 140, x2: 270, y2: 140, class: 'line s0'}), svg('line', {x1: 150, y1: 140, x2: 150 + 120 * b[0], y2: 140 - 120 * b[1], class: 'line s1'}),
      svg('text', {x: 275, y: 136, class: 'end'}, 'a'), svg('text', {x: 155 + 125 * b[0], y: 138 - 125 * b[1]}, 'b'));
    const d = a[0] * b[0] + a[1] * b[1];
    return [art, line(`a · b = 1×${num(b[0])} + 0×${num(b[1])} = ${num(d)}`), el('p', d > 0.7 ? 'Pointing the same way: a large score.' : d > -0.3 ? 'Near right angles: a score near zero.' : 'Pointing apart: a negative score.')];
  });
};

const matrixLab = () => {
  const m = [[1, 0.5], [0, 1]];
  return live(redraw => m.flatMap((row, i) => row.map((v, j) => slider(`Row ${i + 1}, column ${j + 1}`, -2, 2, 0.5, v, x => { m[i][j] = x; redraw(); }))), () => {
    const art = svg('svg', {viewBox: '-4 -4 8 8', class: 'chart square', role: 'img', 'aria-label': 'A square before and after the matrix' });
    const shape = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const moved = shape.map(([x, y]) => [x * m[0][0] + y * m[1][0], x * m[0][1] + y * m[1][1]]);
    const poly = (p, c) => svg('polygon', {points: p.map(([x, y]) => x + ',' + -y).join(' '), class: c});
    art.append(svg('line', {x1: -4, x2: 4, y1: 0, y2: 0, class: 'grid'}), svg('line', {y1: -4, y2: 4, x1: 0, x2: 0, class: 'grid'}), poly(shape, 'before'), poly(moved, 'after'));
    return [art, line(`[1, 1] × matrix = [1×${m[0][0]} + 1×${m[1][0]}, 1×${m[0][1]} + 1×${m[1][1]}] = [${num(m[0][0] + m[1][0], 1)}, ${num(m[0][1] + m[1][1], 1)}]`), el('p', 'Dashed: the original square. Filled: where every point of it lands.')];
  });
};

const normalizeLab = () => {
  const xs = [2, 4, 6, 8];
  return live(redraw => xs.map((v, i) => slider('Value ' + (i + 1), -10, 10, 1, v, x => { xs[i] = x; redraw(); })), () => {
    const mean = xs.reduce((a, b) => a + b) / xs.length;
    const sd = Math.sqrt(xs.reduce((a, x) => a + (x - mean) ** 2, 0) / xs.length);
    return [line(`mean = ${num(mean)}   standard deviation = ${num(sd)}`), line('new value = (old − mean) ÷ standard deviation'), line('[' + xs.map(x => num(sd ? (x - mean) / sd : 0)).join(', ') + ']')];
  });
};

const softmaxLab = () => {
  const z = [2, 1, 0];
  return add(el('div'), lineChart({series: [{name: 'e^x', points: sample(Math.exp, [-2, 3])}], x: [-2, 3], y: [0, 20], xLabel: 'x', yLabel: 'e^x'}),
    el('p', 'e^x is always positive and climbs faster and faster. Tap the curve to read it.'),
    live(redraw => z.map((v, i) => slider('Score ' + 'ABC'[i], -4, 4, 0.5, v, x => { z[i] = x; redraw(); })), () => [
      line('e^score: ' + z.map(x => num(Math.exp(x))).join('   ') + '   total ' + num(z.reduce((a, x) => a + Math.exp(x), 0))),
      bars(softmax(z).map((p, i) => ['ABC'[i], p]))]));
};

const reluLab = () => {
  let x = -1;
  return live(redraw => [slider('Input', -3, 3, 0.25, x, v => { x = v; redraw(); })], () => [
    lineChart({series: [{name: 'ReLU', points: sample(v => Math.max(0, v), [-3, 3])}], x: [-3, 3], y: [0, 3], xLabel: 'in', yLabel: 'out', marker: [x, Math.max(0, x)]}),
    line(`ReLU(${x}) = max(0, ${x}) = ${Math.max(0, x)}`)]);
};

const lossLab = () => {
  let p = 0.5;
  return live(redraw => [slider('Chance given to the right word', 0.01, 1, 0.01, p, v => { p = v; redraw(); })], () => [
    lineChart({series: [{name: 'loss', points: sample(v => -Math.log(v), [0.01, 1])}], x: [0, 1], y: [0, 5], xLabel: 'chance', yLabel: 'loss', marker: [p, -Math.log(p)]}),
    line(`loss = −ln(${num(p)}) = ${num(-Math.log(p))}`)]);
};

const descentLab = () => {
  let w = -2, rate = 0.2, path = [-2];
  const f = v => (v - 1) ** 2;
  return live(redraw => [slider('Learning rate', 0.05, 1.1, 0.05, rate, v => { rate = v; w = -2; path = [w]; redraw(); }),
    add(el('div', undefined, 'row'), button('Take a step', () => { w -= rate * 2 * (w - 1); path.push(w); redraw(); }, 'primary'), button('Start again', () => { w = -2; path = [w]; redraw(); }))], () => [
    lineChart({series: [{name: 'loss', points: sample(f, [-3, 5])}], x: [-3, 5], y: [0, 16], xLabel: 'weight', yLabel: 'loss', marker: [Math.max(-3, Math.min(5, w)), f(w)]}),
    line(`w = ${num(w)}   slope f′(w) = 2(w − 1) = ${num(2 * (w - 1))}`),
    line(`next w = w − ${rate} × slope = ${num(w - rate * 2 * (w - 1))}`),
    el('p', Math.abs(w - 1) > 4 ? 'It flew out of the valley: the steps are too big.' : Math.abs(w - 1) < 0.05 ? `At the bottom after ${path.length - 1} steps.` : 'Press “Take a step”. Try a rate above 1.')]);
};

const chainLab = () => {
  let w = 0.5;
  const x = 2, target = 3;
  return live(redraw => [slider('Weight w', -1, 3, 0.1, w, v => { w = v; redraw(); })], () => {
    const guess = w * x, miss = guess - target;
    return [line(`forward:  guess = w × ${x} = ${num(guess)}`), line(`          miss  = guess − ${target} = ${num(miss)}`), line(`          loss  = miss² = ${num(miss * miss)}`),
      line(`backward: d loss / d miss  = 2 × miss = ${num(2 * miss)}`), line(`          d miss / d guess = 1`), line(`          d guess / d w    = ${x}`),
      line(`chain rule: d loss / d w = ${num(2 * miss)} × 1 × ${x} = ${num(4 * miss)}`), el('p', Math.abs(miss) < 0.01 ? 'Loss is zero: nothing to fix.' : `The slope is ${miss < 0 ? 'negative, so increase' : 'positive, so decrease'} w.`)];
  });
};

const temperatureLab = () => {
  const z = [3, 2, 0.5];
  let t = 1;
  const at = v => softmax(z.map(s => s / v));
  return live(redraw => [slider('Temperature', 0.1, 4, 0.1, t, v => { t = v; redraw(); })], () => [
    bars(at(t).map((p, i) => [['cat', 'dog', 'eel'][i], p])),
    lineChart({series: ['cat', 'eel'].map((name, k) => ({name, points: sample(v => at(v)[k * 2], [0.1, 4])})), x: [0.1, 4], y: [0, 1], xLabel: 'T', yLabel: 'chance', marker: [t, at(t)[0]]})]);
};

const positionLab = () => el('p', 'Turn position off in the “Break it” card on the main page and watch what happens to the answers.');

function weightsLab(ctx) {
  const names = {embed: 'word numbers', position: 'position numbers', query: 'query table', key: 'key table', value: 'value table', mixOut: 'mixing table', up: 'widening table', upBias: 'widening offsets', down: 'narrowing table', downBias: 'narrowing offsets', output: 'scoring table'};
  const rows = Object.entries(ctx.model.w).map(([k, m]) => [`${names[k]} ${m.rows}×${m.cols}`, m.data.length]).sort((a, b) => b[1] - a[1]);
  const top = rows[0][1];
  return add(el('div'), ...rows.map(([name, n]) => { const fill = el('b'); fill.style.width = n / top * 100 + '%'; return add(el('div', undefined, 'bar'), el('span', name), add(el('i'), fill), el('span', String(n))); }),
    line('total = ' + ctx.model.size.toLocaleString('en-US') + ' adjustable numbers'));
}

export const TOPICS = {
  tokens: {title: 'Tokens and IDs', words: ['A computer calculates with numbers, so the text is cut into pieces called tokens and each different piece gets a number, its ID.', 'This model cuts at words and punctuation. Large models usually cut into word pieces, so a rare word can be built from common parts.'], school: 'It is a function from a set of words to the whole numbers 0, 1, 2, … and it can be reversed.', formula: ['"the boat ?" → [the, boat, ?] → [3, 17, 9]'], quiz: ['Does ID 17 mean “more” than ID 3?', ['Yes', 'No'], 1, 'An ID is only a name tag, like a shirt number.']},
  vectors: {title: 'Vectors and the dot product', words: ['Each word is stored as a list of 32 numbers, called a vector. Training chooses the numbers.', 'The dot product compares two vectors: multiply them position by position and add.'], school: 'You may know vectors with 2 or 3 coordinates. With 32 there is no picture, but every rule works the same way.', formula: ['a · b = a₁b₁ + a₂b₂ + … + aₙbₙ', 'a · b = |a| |b| cos(angle)'], lab: dotLab, quiz: ['What is (1, 2) · (3, 4)?', ['7', '11', '24'], 1, '1×3 + 2×4 = 11.']},
  matrix: {title: 'Matrices: many sums at once', words: ['A matrix is a rectangle of numbers. Multiplying a row of numbers by a matrix gives a new row: each new number is one dot product with a column.', 'Almost everything inside the model is this one operation.'], school: 'Think of a system of linear expressions such as 2a + b and a + 3b. The matrix stores the coefficients.', formula: ['(x × W)ⱼ = x₁W₁ⱼ + x₂W₂ⱼ + … + xₙWₙⱼ', 'sizes: (1 × 32) · (32 × 64) → (1 × 64)'], lab: matrixLab, quiz: ['A 7 × 32 table times a 32 × 64 table gives…', ['7 × 64', '32 × 32', '64 × 7'], 0, 'The inner sizes match and disappear.']},
  position: {title: 'Why position numbers?', words: ['“dog bites man” and “man bites dog” use the same words. Without extra information the model would see the same set of vectors.', 'So each position also has its own learned list, which is added to the word’s list.'], school: 'Vector addition: add coordinate by coordinate.', formula: ['input = word numbers + position numbers'], lab: positionLab, quiz: ['Two copies of “the” at different places have…', ['identical inputs', 'different inputs'], 1, 'Same word numbers, different position numbers.']},
  normalize: {title: 'Normalising', words: ['After many multiplications and additions, numbers can grow or shrink wildly, and learning becomes unstable.', 'So each row is shifted to have average 0 and rescaled to have standard deviation 1.'], school: 'These are exactly z-scores from statistics.', formula: ['z = (x − mean) ÷ standard deviation'], lab: normalizeLab, quiz: ['After normalising, the average of a row is…', ['0', '1', '32'], 0, 'Subtracting the mean centres it on zero.']},
  qkv: {title: 'Query, key and value', words: ['Each word makes three new vectors. The query says what it is looking for. The key says what it offers. The value is what it hands over if chosen.', 'A word’s query is compared with every earlier key by dot product. Good matches get bigger shares of their values.'], school: 'Like a library search: your search phrase (query) is matched against book titles (keys), and you take home the contents (values).', formula: ['q = x Wq    k = x Wk    v = x Wv', 'score = (q · k) ÷ √32', 'shares = softmax(scores)    result = Σ share × v'], quiz: ['Why may a word not look at later words?', ['They are too long', 'That would reveal the answer it must predict'], 1, 'At prediction time the future does not exist yet.']},
  softmax: {title: 'Softmax: scores into chances', words: ['Scores can be any size and can be negative. Chances must be positive and add up to 1.', 'Softmax raises e to each score, then divides by the total. Bigger scores get much bigger shares.'], school: 'The exponential function, then the same “part ÷ whole” as in probability.', formula: ['pᵢ = e^(sᵢ) ÷ (e^(s₁) + … + e^(sₙ))'], lab: softmaxLab, quiz: ['Two equal scores give…', ['50% and 50%', '100% and 0%'], 0, 'Equal inputs, equal shares.']},
  residual: {title: 'Adding the input back', words: ['After attention, and again after the thinking layer, the model adds what it had before. These are residual connections.', 'Each part then only needs to work out a correction. It also gives training a short route back to the early tables.'], school: 'Like f(x) = x + g(x): the derivative is 1 + g′(x), so the slope does not vanish even when g′ is tiny.', formula: ['output = input + change'], quiz: ['If a part outputs all zeros, the row…', ['is erased', 'passes through unchanged'], 1, 'x + 0 = x.']},
  relu: {title: 'ReLU and why bends matter', words: ['ReLU replaces negative numbers with 0 and keeps positive ones.', 'Without a bend like this, two matrix steps in a row would collapse into one matrix step, and the model could only draw straight-line relationships.'], school: 'A piecewise function, like the absolute value.', formula: ['ReLU(x) = max(0, x)', '(x A) B = x (A B)  ← no bend, so one matrix would do'], lab: reluLab, quiz: ['ReLU(−5) is…', ['−5', '0', '5'], 1, 'Negative becomes zero.']},
  temperature: {title: 'Temperature', words: ['Before softmax, every score is divided by a number T, the temperature.', 'Small T exaggerates the gaps, so the favourite nearly always wins. Large T flattens them.'], school: 'Dividing by T < 1 stretches the graph of scores; the exponential then magnifies the stretch.', formula: ['pᵢ = softmax(sᵢ ÷ T)'], lab: temperatureLab, quiz: ['As T grows very large, the chances…', ['become equal', 'become 100% / 0%'], 0, 'All scores divided by T approach 0, and e⁰ = 1 for each.']},
  loss: {title: 'Loss: measuring how wrong', words: ['For each position the model gave some chance p to the word that really came next. The loss is −ln p.', 'Certain and right gives 0. Confident and wrong gives a large number.'], school: 'The natural logarithm of a number between 0 and 1 is negative, so the minus sign makes the loss positive.', formula: ['loss = −ln(p of the true word)', 'total = average over all words'], lab: lossLab, quiz: ['Which is worse?', ['p = 0.5', 'p = 0.01'], 1, '−ln 0.01 ≈ 4.6, −ln 0.5 ≈ 0.69.']},
  descent: {title: 'Gradient descent', words: ['Training means changing the weights so that the loss goes down. For each weight we find the slope: how the loss changes if that weight grows a little.', 'Then every weight takes a small step against its slope. This page uses a refinement called Adam, which adjusts each weight’s step size.'], school: 'It is the derivative. Positive slope: go left. Negative slope: go right. With 14,816 weights there are 14,816 slopes, together called the gradient.', formula: ['w_new = w − rate × (d loss / d w)'], lab: descentLab, quiz: ['The slope is positive. You should…', ['increase w', 'decrease w'], 1, 'Move against the slope to go down.']},
  backprop: {title: 'Backpropagation', words: ['The model is a long chain of simple steps. Backpropagation gets every slope in one pass, from the loss back to the start.', 'Each step knows its own derivative, and the chain rule multiplies them together.'], school: 'The chain rule: (f(g(x)))′ = f′(g(x)) · g′(x).', formula: ['d loss/dw = d loss/d miss × d miss/d guess × d guess/dw'], lab: chainLab, quiz: ['Backpropagation goes…', ['from input to loss', 'from loss back to the weights'], 1, 'Forward computes values; backward computes slopes.']},
  weights: {title: 'What are the weights?', words: ['Every adjustable number in the model. They start random; after training they are the model’s entire knowledge.'], school: 'Like the a, b, c in ax² + bx + c, but thousands of them, found by trial and correction.', formula: ['bigger models: billions of weights'], lab: weightsLab, quiz: ['Where is the fact “the boat is blue” stored?', ['In a text file inside the model', 'Spread across many weights'], 1, 'There is no lookup table of facts.']},
  memorise: {title: 'Memorising or understanding?', words: ['With very little text, the cheapest way to lower the loss is to remember the lines. That is called overfitting.', 'The test is wording the model did not study. More varied examples usually help.'], school: 'Like learning past exam answers by heart, then meeting a new question.', formula: ['training score high + new score low = overfitting'], quiz: ['How do you detect it?', ['Test on the training lines', 'Test on lines it has not seen'], 1, 'Only unseen text shows whether a pattern generalises.']}
};

const dialog = () => document.getElementById('info');
export function open(id, ctx) {
  const t = TOPICS[id], box = dialog();
  const body = box.querySelector('#info-body');
  body.replaceChildren(el('h2', t.title), ...t.words.map(w => el('p', w)),
    add(el('div', undefined, 'school'), el('strong', 'From school'), el('p', t.school)),
    el('h3', 'The maths'), ...t.formula.map(line));
  if (t.lab) body.append(el('h3', 'Play with it'), t.lab(ctx));
  body.append(quiz(...t.quiz));
  if (!box.open) box.showModal();
  box.scrollTop = 0;
}
export const bubble = (id, ctx) => {
  const b = button('ⓘ ' + TOPICS[id].title, () => open(id, ctx()), 'bubble');
  b.setAttribute('aria-haspopup', 'dialog');
  return b;
};
