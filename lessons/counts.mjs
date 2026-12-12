import {el, add, card, svg, drawing, clickable, problem, analogy, steps, code, confusions, recap, table, bar, textBox, live, percent} from './kit.mjs';
import {run as count} from '../chapters/bigram.mjs';
import {run as tokenize} from '../chapters/tokenizer.mjs';

export const sample = 'bell rings bell fades bell rings';

function graph() {
  const box = card('The model, drawn as a map');
  box.append(el('p', 'Each circle is a word. An arrow means “this word was followed by that one”. A thicker arrow was seen more often. Select a circle to see what can come next.'));
  const picture = el('div'), detail = el('div'), say = live('say');
  let sentence = sample, chosen = 0;
  function draw() {
    const {vocabulary, ids} = tokenize(sentence);
    if (!vocabulary.length) { picture.replaceChildren(); detail.replaceChildren(); say.textContent = 'Type a few words.'; return; }
    chosen = Math.min(chosen, vocabulary.length - 1);
    const {counts, probabilities} = count(sentence, ids.indexOf(chosen));
    const art = drawing(520, 360, 'Words as circles joined by arrows for each observed next word');
    const marker = svg('marker', {id: 'tip', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 12, markerHeight: 12, markerUnits: 'userSpaceOnUse', orient: 'auto'});
    marker.append(svg('path', {d: 'M0 0L10 5L0 10z', class: 'tip'}));
    art.append(add(svg('defs'), marker));
    const tooMany = vocabulary.length > 8;
    const at = i => { const a = -Math.PI / 2 + i * 2 * Math.PI / vocabulary.length; return [260 + 165 * Math.cos(a), 180 + 118 * Math.sin(a)]; };
    if (!tooMany) counts.forEach((row, i) => row.forEach((n, j) => {
      if (!n) return;
      const [x1, y1] = at(i), [x2, y2] = at(j);
      let d, lx, ly;
      if (i === j) { d = `M${x1 - 18} ${y1 - 28} C${x1 - 60} ${y1 - 85} ${x1 + 60} ${y1 - 85} ${x1 + 18} ${y1 - 30}`; lx = x1; ly = y1 - 74; }
      else {
        // Curve each arrow to one side, so the arrow coming back does not sit on top of it.
        const length = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / length, uy = (y2 - y1) / length;
        const cx = (x1 + x2) / 2 - uy * 45, cy = (y1 + y2) / 2 + ux * 45;
        d = `M${x1 + ux * 34} ${y1 + uy * 34} Q${cx} ${cy} ${x2 - ux * 36} ${y2 - uy * 36}`;
        lx = (x1 + 2 * cx + x2) / 4; ly = (y1 + 2 * cy + y2) / 4;
      }
      art.append(svg('path', {d, class: 'wire' + (i === chosen ? ' on' : ''), 'stroke-width': 1 + n * 2, 'marker-end': 'url(#tip)'}),
        svg('text', {x: lx, y: ly + 5, class: 'count'}, n + '×'));
    }));
    if (!tooMany) vocabulary.forEach((word, i) => {
      const [x, y] = at(i), g = svg('g');
      g.append(svg('circle', {cx: x, cy: y, r: 33, class: 'node' + (i === chosen ? ' on' : '')}), svg('text', {x, y: y + 5}, word.slice(0, 7)));
      art.append(clickable(g, 'Show what follows ' + word, () => { chosen = i; draw(); }));
    });
    picture.replaceChildren(tooMany ? el('p', 'More than 8 different words is too crowded to draw. Try a shorter sentence.') : art);
    const total = counts[chosen].reduce((a, b) => a + b, 0);
    say.textContent = total ? `“${vocabulary[chosen]}” was followed by another word ${total} time${total > 1 ? 's' : ''}.` : `Nothing ever followed “${vocabulary[chosen]}”, so this model has no prediction for it.`;
    detail.replaceChildren(...vocabulary.map((w, j) => [w, probabilities[j]]).filter(([, p]) => p > 0).map(([w, p]) => bar(w, p)));
  }
  add(box, textBox('Sentence', sentence, v => { sentence = v; chosen = 0; draw(); }), picture, say, detail);
  draw();
  return box;
}

export function lesson() {
  const {tokens, ids, vocabulary} = tokenize(sample);
  const {counts} = count(sample, 0);
  const pairs = ids.slice(1).map((_, i) => tokens[i] + ' → ' + tokens[i + 1]);
  const oneHot = vocabulary.map(w => Number(w === 'bell'));
  return [
    problem('We now have words as numbers and a way to do sums. We still have no model. Given “bell”, what should come next?',
      'The simplest honest answer: look at what came after “bell” in text we have already read, and keep score.'),
    analogy(['Your phone keyboard suggests the next word. A very basic version keeps a tally: every time you type one word after another, it adds a mark. Later it suggests whichever has the most marks.'],
      [['Bigram', 'Two tokens side by side. “bigram model” = predict from the one previous token.'], ['Count table', 'Rows are the current word, columns are the next word.'],
       ['Probability', 'A count divided by the total of its row.'], ['Training', 'For this model, training is just the counting.']]),
    graph(),
    steps([
      ['Start with a tiny text', 'Six words, three of them different.', sample],
      ['Slide a window of two over it', 'Six tokens give five neighbouring pairs. The text itself tells us the right answer each time.', pairs.join('  ·  ')],
      ['Put one tally mark per pair', 'Row = first word of the pair. Column = second word.', table(['now ↓ / next →', ...vocabulary], counts.map((row, i) => [vocabulary[i], ...row]), 0)],
      ['Divide the “bell” row by its total', 'The row is [0, 2, 1], total 3.', table(['next word', 'sum', 'chance'], [['rings', '2 ÷ 3', percent(2 / 3)], ['fades', '1 ÷ 3', percent(1 / 3)]])],
      ['See the matrix from chapter 2', 'Write “the current word is bell” as a list with a single 1 (a “one-hot” list). Multiply it by the grid of chances and every other row is multiplied by 0. What is left is the bell row. Your count table is a weight matrix.',
        '[' + oneHot.join(', ') + '] × chances = [0, 0.67, 0.33]']
    ]),
    code('bigram.mjs', [['counts', 'A square grid, one row and one column per vocabulary word, starting at zero.'], ['counts[ids[i-1]][ids[i]]++', 'The whole of training: one tally mark for each neighbouring pair.'],
      ['row.map(n => n/total)', 'Turn one row of counts into chances that add up to 1.']]),
    confusions([
      ['“0% means it can never happen.”', 'It only means it was never seen in this text. Real count models reserve a little chance for unseen words. This is called smoothing.'],
      ['“It understands the sentence.”', 'It looks at exactly one previous word. “the bell” and “a silent bell” give the same prediction.'],
      ['“Can it look back further?”', 'Yes, by using two or more previous words as the row. The command-line model in this project uses up to four characters. The table grows quickly, and most long contexts are never seen.']
    ]),
    recap(['A count model predicts from how often one word followed another.', 'Counts divided by the row total give probabilities.', 'Its weakness: it only sees one previous word, and it learns nothing about words being alike.'],
      'To do better, a word needs a richer description than a row number. That is the next chapter.',
      ['in “the bell rang the bell stopped”, what can follow “bell”?', '“rang” and “stopped”, seen once each, so 50% each.'])
  ];
}
