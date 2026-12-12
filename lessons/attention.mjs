import {el, add, card, svg, drawing, clickable, problem, analogy, steps, code, confusions, recap, table, bar, slider, textBox, live, fixed, list, percent} from './kit.mjs';
import {run as attend, softmax} from '../chapters/attention.mjs';
import {run as tokenize} from '../chapters/tokenizer.mjs';

export const sample = 'bell rings bell fades';
const dot = (a, b) => a.reduce((sum, x, j) => sum + x * b[j], 0);

// The full working for one token: a row per word it is allowed to see.
function working(tokens, vectors, weights, i) {
  return table(['looks at', 'multiply matching numbers and add', 'score (÷ 2)', 'e^score', 'share'],
    vectors.slice(0, i + 1).map((key, j) => {
      const products = vectors[i].map((x, k) => fixed(x * key[k])).join(' + ').replaceAll('+ -', '− ');
      const score = dot(vectors[i], key) / 2;
      return [j + ' · ' + tokens[j], products + ' = ' + fixed(dot(vectors[i], key)), fixed(score), fixed(Math.exp(score)), percent(weights[i][j])];
    }));
}

function arcs() {
  const box = card('Who is this word looking at?');
  box.append(el('p', 'Select a word. Lines go to the words it can use. A thicker line means it takes a bigger share from that word. Words to the right are in the future, so they are blocked.'));
  const picture = el('div'), detail = el('div'), say = live('say');
  let sentence = sample, chosen = 2;
  function draw() {
    const {tokens} = tokenize(sentence);
    const shown = tokens.slice(0, 7);
    if (!shown.length) { picture.replaceChildren(); detail.replaceChildren(); say.textContent = 'Type a few words.'; return; }
    chosen = Math.min(chosen, shown.length - 1);
    const {weights, vectors} = attend(shown.join(' '));
    const gap = 640 / shown.length, x = i => gap * i + gap / 2;
    const art = drawing(640, 230, 'Lines from the selected word back to earlier words, sized by share');
    weights[chosen].forEach((w, j) => {
      const height = j === chosen ? 40 : 40 + (chosen - j) * 30;
      const d = j === chosen ? `M${x(j) - 16} 160 C${x(j) - 40} 95 ${x(j) + 40} 95 ${x(j) + 16} 160` : `M${x(chosen)} 160 Q${(x(chosen) + x(j)) / 2} ${160 - Math.min(height, 130)} ${x(j)} 160`;
      art.append(svg('path', {d, class: 'wire on', 'stroke-width': 1 + w * 14}));
      art.append(svg('text', {x: x(j), y: 222, class: 'count'}, percent(w)));
    });
    shown.forEach((word, i) => {
      const g = svg('g'), future = i > chosen;
      g.append(svg('rect', {x: x(i) - gap / 2 + 5, y: 160, width: gap - 10, height: 40, rx: 8, class: 'node' + (i === chosen ? ' on' : '') + (future ? ' blocked' : '')}),
        svg('text', {x: x(i), y: 185}, word.slice(0, 8)));
      if (future) art.append(svg('text', {x: x(i), y: 222, class: 'count'}, 'blocked'));
      art.append(clickable(g, 'Look from ' + word + ' at position ' + i, () => { chosen = i; draw(); }));
    });
    picture.replaceChildren(art);
    say.textContent = `Position ${chosen}, “${shown[chosen]}”, takes ` + weights[chosen].map((w, j) => percent(w) + ' from ' + j + ' · ' + shown[j]).join(', ') + '.' + (tokens.length > 7 ? ' (First 7 tokens drawn.)' : '');
    detail.replaceChildren(working(shown, vectors, weights, chosen));
  }
  add(box, textBox('Sentence', sentence, v => { sentence = v; draw(); }), picture, say, el('h4', 'The working behind those shares'), detail);
  draw();
  return box;
}

function softmaxToy() {
  const box = card('A closer look: softmax, from scores to shares');
  box.append(el('p', 'Scores can be any size, even negative. We need shares that are all positive and add up to 100%. Softmax does it in two moves: raise the number e (about 2.718) to each score, which makes everything positive and stretches the gaps; then divide each result by the total. Move the scores and watch.'));
  const scores = [2, 1, 0], out = el('div');
  const draw = () => out.replaceChildren(...softmax(scores).map((p, i) => bar('word ' + 'ABC'[i], p)));
  add(box, ...scores.map((s, i) => slider('Score of word ' + 'ABC'[i], {min: -3, max: 3, step: 0.5, value: s}, v => { scores[i] = v; draw(); })), out);
  draw();
  return box;
}

export function lesson() {
  const {tokens} = tokenize(sample);
  const {weights, mixed, vectors} = attend(sample);
  const i = 1;
  const scores = vectors.slice(0, i + 1).map(k => dot(vectors[i], k) / 2);
  return [
    problem('The count model looks at one previous word. Our vectors are no better: each one describes a single word and its position, and nothing about what came before.',
      'To use context, a word needs a way to pull in information from earlier words, taking more from some and less from others. That is attention.'),
    analogy(['You are mixing paint. You take 30% from one pot and 70% from another and get a new colour. Attention builds a new vector for each word this way: a mix of the vectors of the words it can see, in chosen shares.',
      'The interesting part is choosing the shares. We give each earlier word a score for how well its numbers line up with ours.'],
      [['Similarity score', 'Multiply two vectors number by number and add up (a dot product). Bigger means they point in a more similar direction.'],
       ['Softmax', 'Turns a list of scores into shares that add up to 100%.'], ['Weighted sum', 'The mix: each vector times its share, then added.'],
       ['Causal mask', '“Causal” means only the past can affect the present. A word may look at itself and earlier words, never later ones.']]),
    arcs(),
    softmaxToy(),
    steps([
      ['Pick a word and hide the future', `We are at position 1, “${tokens[1]}”. It can see positions 0 and 1 only.`, tokens.slice(0, i + 1).join('  ·  ') + '  ·  ✕  ✕'],
      ['Write down the vectors', 'From chapter 4.', table(['word', 'vector'], vectors.slice(0, i + 1).map((v, j) => [j + ' · ' + tokens[j], list(v)]))],
      ['Score each visible word', 'Dot product with our own vector, then divide by 2. Two is the square root of 4, the number of coordinates. Without it, longer vectors would give huge scores and one word would take nearly everything.',
        scores.map((s, j) => `score(${tokens[j]}) = ${fixed(s)}`).join('   ')],
      ['Softmax the scores', 'e to each score, then divide by the total.', scores.map((s, j) => `e^${fixed(s)} = ${fixed(Math.exp(s))}`).join('   ') + '  →  ' + weights[i].map(percent).join(' and ')],
      ['Mix the vectors', 'Each vector times its share, added coordinate by coordinate.', `${fixed(weights[i][0])} × ${list(vectors[0])} + ${fixed(weights[i][1])} × ${list(vectors[1])} = ${list(mixed[i])}`],
      ['Do this for every position', 'Each word gets its own shares and its own mix. Position 0 can only see itself, so it takes 100% from itself.', table(['', ...tokens], weights.map((row, a) => [tokens[a], ...tokens.map((_, b) => b <= a ? percent(row[b]) : '—')]))]
    ]),
    code('attention.mjs', [['vectors.slice(0,i+1)', 'The causal mask: only positions up to i are even scored.'], ['Math.sqrt(query.length)', 'The “divide by 2” step.'],
      ['s-peak', 'Subtracting the largest score first avoids enormous numbers. The shares come out the same.'], ['multiply(row,vectors)', 'The mix is a matrix multiplication from chapter 2: shares × vectors.']]),
    confusions([
      ['“Real models use queries, keys and values.”', 'Yes. They first multiply each vector by three learned matrices: a query (“what am I looking for?”), a key (“what do I offer?”) and a value (“what do I pass on?”). Here all three are just the vector itself, so nothing about attention is learned in this lab.'],
      ['“A high share means the model understands the link.”', 'It only means the numbers lined up. With our hand-made vectors, shares mostly reflect word IDs and positions.'],
      ['“Is this expensive?”', 'Every word is compared with every earlier word. Twice as many words means about four times as many comparisons.']
    ]),
    recap(['Attention gives each word a new vector that mixes in earlier words.', 'Scores come from dot products. Softmax turns scores into shares.', 'The causal mask stops a word from seeing the future it is meant to predict.'],
      'So far nothing has learned from mistakes. The next chapter adds that.',
      ['where does the first word’s attention go?', 'All of it to itself. There is nothing earlier to look at.'])
  ];
}
