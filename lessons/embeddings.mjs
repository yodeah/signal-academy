import {el, add, card, svg, drawing, clickable, problem, analogy, steps, code, confusions, recap, textBox, live, fixed, list} from './kit.mjs';
import {run as embed, vector} from '../chapters/embedding.mjs';
import {run as tokenize} from '../chapters/tokenizer.mjs';

export const sample = 'bell rings bell';

// One 2D map: each token is a dot at (first number, second number).
function map(title, points, chosen, choose) {
  const art = drawing(300, 320, title, 'half');
  const px = x => 150 + x * 110, py = y => 170 - y * 110;
  art.append(svg('text', {x: 150, y: 22, class: 'big'}, title), svg('circle', {cx: 150, cy: 170, r: 110, class: 'guide'}),
    svg('line', {x1: 25, y1: 170, x2: 275, y2: 170, class: 'guide'}), svg('line', {x1: 150, y1: 45, x2: 150, y2: 295, class: 'guide'}));
  // Tokens that share a spot are drawn once, with their positions listed together.
  const spots = new Map();
  points.forEach(([x, y, label], i) => {
    const key = x.toFixed(3) + ',' + y.toFixed(3);
    if (!spots.has(key)) spots.set(key, {x, y, label, at: []});
    spots.get(key).at.push(i);
  });
  for (const spot of spots.values()) {
    const on = spot.at.includes(chosen), g = svg('g');
    g.append(svg('circle', {cx: px(spot.x), cy: py(spot.y), r: on ? 13 : 9, class: 'dot' + (on ? ' on' : '')}),
      svg('text', {x: px(spot.x), y: py(spot.y) - 18}, spot.label));
    art.append(clickable(g, 'Select ' + spot.label, () => choose(spot.at.find(i => i !== chosen) ?? spot.at[0])));
  }
  return art;
}

function explorer() {
  const box = card('Words as places on a map');
  box.append(el('p', 'Every token gets four numbers. We can draw them two at a time: the first pair says which word, the second pair says where in the sentence. Select a dot or a word.'));
  const chips = el('div', undefined, 'row'), maps = el('div', undefined, 'two'), say = live('say');
  let sentence = sample, chosen = 0;
  function draw() {
    const {tokens} = tokenize(sentence);
    const vectors = embed(sentence).slice(0, 8);
    if (!vectors.length) { chips.replaceChildren(); maps.replaceChildren(); say.textContent = 'Type a few words.'; return; }
    chosen = Math.min(chosen, vectors.length - 1);
    const choose = i => { chosen = i; draw(); };
    chips.replaceChildren(...vectors.map((_, i) => { const b = el('button', i + ' · ' + tokens[i], 'chip' + (i === chosen ? ' active' : '')); b.onclick = () => choose(i); return b; }));
    maps.replaceChildren(
      map('Which word', vectors.map((v, i) => [v[0], v[1], tokens[i]]), chosen, choose),
      map('Which position', vectors.map((v, i) => [v[2], v[3], 'pos ' + i]), chosen, choose));
    say.textContent = `“${tokens[chosen]}” at position ${chosen} = ${list(vectors[chosen])}` + (tokens.length > 8 ? ' (only the first 8 tokens are drawn)' : '');
  }
  add(box, textBox('Sentence', sentence, v => { sentence = v; chosen = 0; draw(); }), chips, maps, say);
  draw();
  return box;
}

export function lesson() {
  const first = vector(0, 0), third = vector(0, 2);
  return [
    problem('An ID is only a name tag. Multiplying by it is meaningless: word 2 is not “twice” word 1. The count table got round this by giving every word its own row, so it can never notice that two words are alike.',
      'We want each word to be described by several numbers that calculations can use. That list of numbers is called a vector, and giving words such lists is called embedding them.'),
    analogy(['A city is not described by its ID in a database. It is described by two numbers, latitude and longitude. With numbers you can measure distance and say which cities are neighbours.',
      'An embedding is the same idea for words, usually with far more than two numbers.'],
      [['Vector', 'An ordered list of numbers, like [0.84, 0.54]. Picture it as a point, or an arrow from the middle to that point.'],
       ['Coordinate (dimension)', 'One of the numbers in the list.'], ['Embedding', 'The vector that stands for a token.'],
       ['Sine and cosine', 'Walk around a circle of radius 1, starting at the top and going clockwise. After walking a distance n, sine is how far right you are and cosine is how far up. In code: Math.sin(n), Math.cos(n). Here they are just a handy way to turn a whole number into two repeatable numbers between −1 and 1.']]),
    explorer(),
    steps([
      ['Look up the ID', 'In “bell rings bell”, the word bell has ID 0.', 'bell → 0'],
      ['Make the two “which word” numbers', 'Add 1 to the ID, then take sine and cosine. A distance of 1 is a little under a sixth of the way round the circle.', `sin(1), cos(1) = ${fixed(first[0])}, ${fixed(first[1])}`],
      ['Make the two “which position” numbers', 'The same recipe, using the position (0 for the first word).', `sin(1), cos(1) = ${fixed(first[2])}, ${fixed(first[3])}`],
      ['Join them', 'The first “bell” becomes a list of four numbers.', list(first)],
      ['Compare with the second “bell”', 'It is at position 2. The word half is identical. The position half differs, so the model can tell the two apart.', list(third)]
    ]),
    code('embedding.mjs', [['id+1', 'Shifted by one, so the first word (ID 0) does not get the plain values 0 and 1.'],
      ['return [...]', 'Two numbers for the word, two for the position, joined into one list.'], ['ids.map(vector)', 'map passes each ID and its position, so one vector is made per token.']]),
    confusions([
      ['“Close dots mean similar words.”', 'Not here. These numbers come from a fixed formula applied to IDs, so closeness is an accident. In real models the numbers are learned, and then words used in similar ways do tend to end up close.'],
      ['“Each number means something, like ‘is an animal’.”', 'Usually a single coordinate has no tidy meaning. The information is spread across the list.'],
      ['“Is this how big models do it?”', 'Same idea, different scale. They use hundreds or thousands of learned coordinates. Position is often added into the word vector, not placed beside it.']
    ]),
    recap(['A vector is a list of numbers that stands for a token and can be calculated with.', 'This course uses two numbers for the word and two for its position.', 'Our numbers are hand-made. Real models learn theirs.'],
      'Each word still knows nothing about its neighbours. Attention fixes that.',
      ['which of the four numbers match for two “bell”s in one sentence?', 'The first two, because the ID is the same. The last two differ because the positions differ.'])
  ];
}
