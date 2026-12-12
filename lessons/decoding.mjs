import {el, add, card, svg, drawing, problem, analogy, steps, code, confusions, recap, table, slider, textBox, live, fixed, percent} from './kit.mjs';
import {run as decode} from '../chapters/decoding.mjs';
import {run as tokenize} from '../chapters/tokenizer.mjs';

export const sample = 'bell rings bell fades bell rings';

function ruler() {
  const box = card('Throw a dart at a ruler');
  box.append(el('p', 'Lay the chances end to end on a line from 0 to 1. Pick a random point. The word you land on is the next word. Bigger chances take up more line, so they get picked more often.'));
  const picture = el('div'), say = live('say');
  let temperature = 1, draw = 0.5;
  function show() {
    const {vocabulary, adjusted, word} = decode(sample, 0, temperature, draw);
    const art = drawing(600, 120, 'Chances laid end to end with a marker at the random draw');
    let start = 0, colour = 0;
    adjusted.forEach((p, i) => {
      if (!p) return;
      const x = 20 + start * 560, w = p * 560;
      art.append(svg('rect', {x, y: 45, width: w, height: 46, class: 'segment s' + (colour++ % 3)}));
      if (w > 30) art.append(svg('text', {x: x + w / 2, y: 74}, vocabulary[i] + (w > 80 ? ' ' + percent(p) : '')));
      start += p;
    });
    const dart = 20 + draw * 560;
    art.append(svg('path', {d: `M${dart - 9} 22 L${dart + 9} 22 L${dart} 44 Z`, class: 'dart'}), svg('line', {x1: dart, y1: 44, x2: dart, y2: 95, class: 'dart-line'}),
      svg('text', {x: 30, y: 112}, '0'), svg('text', {x: 570, y: 112}, '1'));
    picture.replaceChildren(art);
    say.textContent = `After “bell”, temperature ${temperature}: the point ${fixed(draw)} lands on “${word}”.`;
  }
  add(box, slider('Temperature', {min: 0.1, max: 3, step: 0.1, value: 1}, v => { temperature = v; show(); }),
    slider('Where the dart lands', {min: 0, max: 0.99, step: 0.01, value: 0.5}, v => { draw = v; show(); }), picture, say);
  show();
  return box;
}

// Repeats the loop: predict, pick, append, predict again.
function writer() {
  const box = card('Write a whole sentence, one pick at a time');
  box.append(el('p', 'A model writes long text by repeating one step: predict from the latest word, pick, add the pick to the text, and go again.'));
  let text = 'bell rings bell fades bell rings bell', written = ['bell'];
  const out = el('code', 'bell', 'ids'), say = live('say');
  const {tokens} = tokenize(text);
  const again = el('button', 'Pick the next word', 'run'), reset = el('button', 'Start over', 'chip');
  again.onclick = () => {
    const last = written.at(-1);
    const {word} = decode(text, tokens.indexOf(last), 1, Math.random());
    written.push(word);
    out.textContent = written.join(' ');
    say.textContent = `Looked at “${last}”, picked “${word}”.`;
    again.disabled = written.length >= 20;
  };
  reset.onclick = () => { written = ['bell']; out.textContent = 'bell'; say.textContent = ''; again.disabled = false; };
  return add(box, el('p', 'Learned from: ' + text, 'aside'), out, say, add(el('div', undefined, 'row'), again, reset));
}

export function lesson() {
  const rows = [0.5, 1, 2].map(t => { const r = decode(sample, 0, t); return [t, percent(r.adjusted[1]), percent(r.adjusted[2])]; });
  return [
    problem('The model answers with a list of chances, for example rings 67%, fades 33%. Text needs one actual word.',
      'Always taking the top word makes the model repeat itself. Picking at random in proportion to the chances gives variety. A setting called temperature controls how adventurous that pick is.'),
    analogy(['A prize wheel with a big slice and a small slice. You usually land on the big one, but not always. Temperature redraws the slices: low makes the big slice even bigger, high makes the slices more equal.'],
      [['Decoding', 'Turning chances into actual words.'], ['Greedy', 'Always take the most likely word.'], ['Sampling', 'Pick at random, weighted by the chances.'],
       ['Temperature', 'A number you choose. Below 1: more predictable. 1: unchanged. Above 1: more surprising.']]),
    ruler(),
    steps([
      ['Start with the chances after “bell”', 'From the counts in chapter 3.', 'rings 2/3   fades 1/3'],
      ['Raise each to the power 1 ÷ temperature', 'At temperature 0.5 the power is 2, so we square them.', '(2/3)² = 4/9   (1/3)² = 1/9'],
      ['Rescale so they add to 100%', 'Divide each by the total, 5/9.', 'rings 80%   fades 20%'],
      ['Compare temperatures', 'The order never changes. Only the gap does.', table(['temperature', 'rings', 'fades'], rows)],
      ['Pick', 'Walk along the ruler, adding up shares, until you pass the random point. In the lab the point is fixed at 0.5 so results repeat.', '0.5 < 0.80 → rings']
    ]),
    writer(),
    code('decoding.mjs', [['p ** (1/temperature)', 'Reshape the chances.'], ['w/sum', 'Rescale to add up to 1.'], ['cumulative+=p', 'Walk along the ruler until the draw is passed.']]),
    confusions([
      ['“A higher temperature makes the model smarter or more creative.”', 'It adds no knowledge. It only gives unlikely words more of a chance, including unhelpful ones.'],
      ['“Can temperature produce a word the model never saw here?”', 'No. In this count model a 0% stays 0% at any temperature.'],
      ['“The slider does nothing!”', 'If the possible words have equal chances, reshaping them changes nothing. You need unequal chances to see an effect.'],
      ['“Do big models do it this way?”', 'They divide their raw scores by the temperature before softmax, which has the same effect. They often also cut off very unlikely words first.']
    ]),
    recap(['A model gives chances; decoding picks a word.', 'Temperature sharpens or flattens the chances without changing their order.', 'Long text is the same pick repeated, each time including what was just written.'],
      'Last question: is the model any good?',
      ['at temperature 1, what happens to the chances?', 'Nothing. The power is 1 and they already add up to 100%.'])
  ];
}
