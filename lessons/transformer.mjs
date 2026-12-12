import {el, add, card, problem, analogy, steps, code, confusions, recap, table, bar, slider, live, fixed, list, percent, svg, drawing} from './kit.mjs';
import {run as attend, softmax} from '../chapters/attention.mjs';
import {run as tokenize} from '../chapters/tokenizer.mjs';
import {multiply} from '../chapters/matrix.mjs';
import {block} from '../chapters/transformer.mjs';
import {fitHead} from '../chapters/prediction-head.mjs';

export const sample = 'bell rings bell fades bell rings';

function parts(text) {
  const {tokens, ids, vocabulary} = tokenize(text);
  const {vectors, mixed} = attend(text);
  const blocks = mixed.map((row, i) => block(vectors[i], row));
  return {tokens, ids, vocabulary, blocks, features: blocks.map(b => b.features)};
}

// The assembly line: one box per operation, with the real numbers flowing through.
function flow() {
  const box = card('The assembly line, top to bottom');
  box.append(el('p', 'Follow one word through the block. Select a word to see its numbers change.'));
  const {tokens, blocks} = parts(sample);
  const picks = el('div', undefined, 'row'), line = el('div', undefined, 'pipe');
  let chosen = 2;
  function draw() {
    const b = blocks[chosen];
    picks.replaceChildren(...tokens.map((t, i) => { const node = el('button', i + ' · ' + t, 'chip' + (i === chosen ? ' active' : '')); node.onclick = () => { chosen = i; draw(); }; return node; }));
    const stage = (title, why, values, cls = '') => add(el('div', undefined, 'station ' + cls), el('strong', title), el('span', why), el('code', values));
    const down = () => el('div', '↓', 'down');
    line.replaceChildren(
      stage('1 · The word’s vector', 'From chapter 4: which word and where.', list(b.vector), 'start'), down(),
      stage('2 · Attention', 'Blend in the earlier words (chapter 5).', list(b.mixed)), down(),
      stage('3 · Add the original back', 'A shortcut around attention, so the word does not lose its own identity in the blend. Called a residual connection.', list(b.added), 'bypass'), down(),
      stage('4 · Normalize', 'Shift so the average is 0, then scale so the spread is 1. Keeps numbers from growing or shrinking out of hand.', list(b.x)), down(),
      stage('5 · Feed-forward, first matrix', 'A matrix gives 2 new numbers, and every negative one is replaced by 0 (called ReLU). That kink lets the block do more than plain weighted sums.', list(b.hidden)), down(),
      stage('6 · Feed-forward, second matrix', 'Back to 4 numbers: a suggested adjustment.', list(b.delta)), down(),
      stage('7 · Add and normalize again', 'Apply the adjustment on top of what we had (another residual), then rescale.', list(b.features), 'bypass'), down(),
      stage('8 · Output matrix → softmax', 'One score per vocabulary word, then shares. This is the part that learns. See below.', 'next-word chances', 'learns'));
  }
  add(box, picks, line);
  draw();
  return box;
}

// Training in slow motion on the smallest possible example.
function training() {
  const box = card('Watch it learn');
  box.append(el('p', 'Text: “bell rings”. After “bell”, the right answer is “rings”. The output matrix starts full of zeros, so the model begins with no opinion: 50% each. Drag the slider to give it more practice passes.'));
  const {ids, vocabulary, features} = parts('bell rings');
  const chances = n => softmax(multiply(features[0], fitHead(features, ids, vocabulary, n)));
  const out = el('div'), say = live('say');
  const history = Array.from({length: 31}, (_, n) => -Math.log(chances(n)[1]));
  function draw(n) {
    const p = chances(n);
    const art = drawing(600, 190, 'Loss falling as the number of training passes grows');
    const x = i => 50 + i * 17.6, y = v => 150 - v / history[0] * 120;
    art.append(svg('line', {x1: 50, y1: 150, x2: 580, y2: 150, class: 'guide'}), svg('line', {x1: 50, y1: 20, x2: 50, y2: 150, class: 'guide'}),
      svg('polyline', {points: history.map((v, i) => x(i) + ',' + y(v)).join(' '), class: 'curve'}), svg('circle', {cx: x(n), cy: y(history[n]), r: 8, class: 'dot on'}),
      svg('text', {x: 315, y: 178}, 'training passes, 0 to 30'), svg('text', {x: 130, y: 18}, 'loss (lower is better)'));
    out.replaceChildren(bar('bell', p[0]), bar('rings', p[1]), art);
    say.textContent = `After ${n} pass${n === 1 ? '' : 'es'}: “rings” gets ${percent(p[1])}. Loss = −ln(${fixed(p[1])}) = ${fixed(history[n])}.`;
  }
  add(box, slider('Training passes', {max: 30, value: 0}, draw), say, out);
  draw(0);
  return box;
}

export function lesson() {
  const {vocabulary, ids, features} = parts('bell rings');
  const x = features[0];
  const head1 = fitHead(features, ids, vocabulary, 1);
  const after = softmax(multiply(x, head1));
  return [
    problem('Attention only blends. Its numbers were set by hand, so no amount of text changes what the model says.',
      'Two things are missing: a few extra processing steps that reshape the blended vector, and a part that can learn by being corrected. Together with attention, these make a transformer block.'),
    analogy(['Think of an assembly line. A part moves from station to station. Each station changes it a little, and the original travels alongside so nothing important gets lost. At the end, an inspector makes a guess.',
      'Learning is what happens when the guess is wrong: you turn the inspector’s dials a tiny amount in the direction that would have helped, and repeat.'],
      [['Residual connection', 'Adding a step’s input back to its output.'], ['Normalize', 'Re-centre a list on 0 and rescale it to a standard spread.'],
       ['Feed-forward layer', 'Matrix, drop the negatives, matrix again.'], ['Output head', 'The last matrix: turns features into one score per word.'],
       ['Target', 'The word that really came next.'], ['Loss', 'One number for how wrong the guess was: −ln(chance given to the target). 0 means certain and right.'],
       ['Learning rate', 'How big each nudge is. Here 0.04.']]),
    flow(),
    training(),
    steps([
      ['Take the features of “bell”', 'What comes out of the assembly line for position 0.', list(x)],
      ['Score every word', 'Features × output matrix. The matrix is all zeros, so both scores are 0.', 'bell: 0   rings: 0'],
      ['Turn scores into chances', 'Softmax of a tie.', 'bell: 50%   rings: 50%'],
      ['Compare with the target', 'The real next word is “rings”, so we wanted [0, 1]. Error = wanted − predicted.', 'error = [0 − 0.5, 1 − 0.5] = [−0.5, 0.5]'],
      ['Nudge each weight', 'change = 0.04 × (that feature) × (that word’s error). If a word should have been likelier, its weights move towards the features; otherwise away.',
        table(['feature', 'value', 'change for bell', 'change for rings'], x.map((v, j) => [j + 1, fixed(v), fixed(head1[j][0], 3), fixed(head1[j][1], 3)]))],
      ['Guess again', 'The same input now leans towards the right answer. Repeat thousands of times over lots of text and this is training. The general method is called gradient descent.', `bell: ${fixed(after[0] * 100, 1)}%   rings: ${fixed(after[1] * 100, 1)}%`]
    ], 'One training pass on “bell rings”.'),
    code('transformer.mjs', [['block(…)', 'Stations 3 to 7 of the assembly line.'], ['Math.max(0,v)', 'ReLU: keep positives, replace negatives with 0.'], ['fitHead(…)', 'The training loop, in prediction-head.mjs.']]),
    add(card('The training loop'), el('p', 'These are the lines in prediction-head.mjs that do the learning.'),
      el('pre', 'const probs = softmax(multiply(features[i], head));   // guess\nconst error = Number(ids[i+1] === k) - probs[k];     // wanted − predicted\nhead[j][k] += 0.04 * features[i][j] * error;         // nudge')),
    confusions([
      ['“Does everything in this model learn?”', 'No. Only the output matrix does. Attention and the two feed-forward matrices are fixed by hand so you can follow them. In a real transformer all of them are learned together, through many stacked blocks.'],
      ['“Low loss means a good model.”', 'It means a good fit to this text. A few words can simply be memorised. Chapter 8 tests on text the model has not seen.'],
      ['“Can it explain its answers?”', 'A model can write a step-by-step explanation, but that is more generated text and can be wrong. Check an explanation against something you can verify, such as the numbers here.']
    ]),
    recap(['A transformer block is attention, shortcuts, rescaling and a small two-matrix network.', 'Training is: guess, compare with the real next word, nudge the weights, repeat.', 'In this lab only the final matrix learns.'],
      'The model now gives chances for the next word. Next: how to pick one.',
      ['with an all-zero output matrix and three words, what chance does each get?', 'One third each. Equal scores give equal shares.'])
  ];
}
