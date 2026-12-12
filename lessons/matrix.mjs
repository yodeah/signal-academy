import {el, add, card, svg, drawing, clickable, problem, analogy, steps, code, confusions, recap, table, slider, live} from './kit.mjs';
import {multiply} from '../chapters/matrix.mjs';

function wiring() {
  const box = card('Turn the dials and watch the sums');
  box.append(el('p', 'Two power sources on the left feed two receivers on the right. Every wire has a weight: how much the receiver gets for each unit of source power. Select a receiver to see its sum.'));
  const inputs = [2, 1], weights = [[2, 1], [1, 3]], names = ['A', 'B'];
  let chosen = 0;
  const picture = el('div'), say = live('say');
  function draw() {
    const out = multiply(inputs, weights);
    const art = drawing(600, 260, `Sources A=${inputs[0]} and B=${inputs[1]} wired to two receivers. Outputs ${out[0]} and ${out[1]}.`);
    const y = i => 65 + i * 130;
    weights.forEach((row, i) => row.forEach((w, j) => {
      const on = j === chosen;
      art.append(svg('line', {x1: 110, y1: y(i), x2: 460, y2: y(j), class: 'wire' + (on ? ' on' : ''), 'stroke-width': 1 + Math.abs(w) * 2}));
      // Labels sit nearer the source end so the two crossing wires do not collide.
      const lx = 110 + 350 * 0.28, ly = y(i) + (y(j) - y(i)) * 0.28;
      art.append(svg('rect', {x: lx - 30, y: ly - 14, width: 60, height: 28, rx: 8, class: 'tag' + (on ? ' on' : '')}), svg('text', {x: lx, y: ly + 5}, '× ' + w));
    }));
    inputs.forEach((v, i) => art.append(svg('circle', {cx: 70, cy: y(i), r: 42, class: 'node source'}),
      svg('text', {x: 70, y: y(i) - 6}, 'source ' + names[i]), svg('text', {x: 70, y: y(i) + 18, class: 'big'}, String(v))));
    out.forEach((v, j) => {
      const g = svg('g');
      g.append(svg('rect', {x: 460, y: y(j) - 42, width: 120, height: 84, rx: 12, class: 'node sink' + (j === chosen ? ' on' : '')}),
        svg('text', {x: 520, y: y(j) - 8}, 'receiver ' + (j + 1)), svg('text', {x: 520, y: y(j) + 22, class: 'big'}, String(v)));
      art.append(clickable(g, `Show the sum for receiver ${j + 1}`, () => { chosen = j; draw(); }));
    });
    picture.replaceChildren(art);
    say.textContent = `Receiver ${chosen + 1} = (A ${inputs[0]} × ${weights[0][chosen]}) + (B ${inputs[1]} × ${weights[1][chosen]}) = ${inputs[0] * weights[0][chosen]} + ${inputs[1] * weights[1][chosen]} = ${out[chosen]}`;
  }
  const dials = add(el('div', undefined, 'two'),
    add(el('div'), ...names.map((n, i) => slider('Source ' + n, {max: 8, value: inputs[i]}, v => { inputs[i] = v; draw(); }))),
    add(el('div'), ...weights.flatMap((row, i) => row.map((w, j) => slider(`Weight ${names[i]} → receiver ${j + 1}`, {min: -3, max: 5, value: w}, v => { weights[i][j] = v; draw(); })))));
  add(box, picture, say, dials);
  draw();
  return box;
}

export function lesson() {
  const grid = (head, rows) => table(head, rows);
  return [
    problem('A model has to turn some numbers (which word is this?) into other numbers (how likely is each next word?).',
      'It needs a calculation whose behaviour can be changed by adjusting numbers, without rewriting code. That calculation is a matrix multiplication. It sounds advanced. It is a handful of multiply-and-add sums done side by side.'),
    analogy(['A shop bill is “quantity × price” for each item, all added up. 2 apples at 3 and 1 bread at 4 is 2×3 + 1×4 = 10.',
      'A matrix multiplication is several bills at once: the same shopping basket, priced at several different shops. Each shop gives one total.'],
      [['Input', 'The quantities in the basket: a list of numbers.'], ['Weight', 'A price: how much one unit of an input counts towards one output.'],
       ['Matrix', 'The whole price list: a grid with one row per input and one column per output.'], ['Output', 'The totals: one number per column.']]),
    wiring(),
    steps([
      ['Write the inputs as a row', 'Source A supplies 2 and source B supplies 1.', '[2, 1]'],
      ['Write the weights as a grid', 'One row per source, one column per receiver.', grid(['', 'Receiver 1', 'Receiver 2'], [['A', 2, 1], ['B', 1, 3]])],
      ['First output: go down the first column', 'Pair each input with the weight in its row, multiply, then add.', '2×2 + 1×1 = 5'],
      ['Second output: go down the second column', 'Same inputs, different weights.', '2×1 + 1×3 = 5'],
      ['Collect the results', 'Two inputs went in, two outputs came out. This “multiply matching pairs and add” is called a dot product.', '[2, 1] × grid = [5, 5]'],
      ['Check the shapes', 'The number of inputs must equal the number of rows. The number of outputs equals the number of columns.', '2 inputs × (2 rows, 2 columns) → 2 outputs']
    ]),
    code('matrix.mjs', [['weights[0].map', 'Make one output for every column.'], ['input.reduce', 'Walk down that column, multiplying and keeping a running total.'],
      ['weights[row][column]', 'The wire from source `row` to receiver `column`.']]),
    confusions([
      ['“Do I multiply cells that sit in the same position?”', 'No. Each output pairs the whole input row with one whole column of the grid, then adds everything into one number.'],
      ['“My textbook draws it the other way round.”', 'Many books write the input as a column on the right. This course writes it as a row on the left. The sums are the same ones.'],
      ['“Where do the weights come from?”', 'Here you set them. In a trained model, the computer sets them by looking at examples. That is chapter 6.']
    ]),
    recap(['A matrix multiplication is many weighted sums done together.', 'Each column of weights produces one output.', 'Changing the weights changes the behaviour without changing the code.'],
      'Next we get our first set of weights in a very direct way: by counting words.',
      ['if A supplies 3 and B supplies 1, what comes out with the starting weights?', '[3×2 + 1×1, 3×1 + 1×3] = [7, 6].'])
  ];
}
