import {el, add, card} from './lessons/kit.mjs';

// The whole course as one pipeline. `chapter` is the zero-based lesson index.
const stages = [
  {name: 'Warm-up: a complete tiny model', note: 'Turn words into numbers, then predict by counting. It is simple, and it really works.', steps: [
    {chapter: 0, name: 'Tokenizer', does: 'Turn words into numbers', from: '"bell rings"', to: '0 1'},
    {chapter: 2, name: 'Next-word counts', does: 'Count which word follows which', from: 'after "bell"', to: 'rings 2 · fades 1'}
  ]},
  {name: 'Upgrade: a model that can use context', note: 'Counting only looks at one previous word. These pieces let earlier words matter too.', steps: [
    {chapter: 1, name: 'Matrix', does: 'The one calculation everything else reuses', from: 'inputs × weights', to: 'outputs'},
    {chapter: 3, name: 'Embeddings', does: 'Describe each word with a list of numbers', from: 'ID 0', to: '[0.84, 0.54, …]'},
    {chapter: 4, name: 'Attention', does: 'Let a word look back at earlier words', from: 'separate lists', to: 'blended lists'},
    {chapter: 5, name: 'Transformer', does: 'Stack the pieces and learn from mistakes', from: 'blended lists', to: 'next-word chances'}
  ]},
  {name: 'Use it, then check it', note: 'A model gives chances. You still have to pick a word and find out whether the model is any good.', steps: [
    {chapter: 6, name: 'Decoding', does: 'Pick one word from the chances', from: 'rings 67% · fades 33%', to: '"rings"'},
    {chapter: 7, name: 'Evaluation', does: 'Test it on text it has not seen', from: 'guesses', to: 'a score'}
  ]}
];
const order = stages.flatMap(stage => stage.steps);

// A one-line "you are here" map shown at the top of every chapter.
export function pipelineStrip(chapter, go) {
  const nav = el('nav', undefined, 'strip');
  nav.setAttribute('aria-label', 'Where this chapter fits');
  order.forEach((step, i) => {
    if (i) nav.append(el('span', '→', 'arrow'));
    const b = el('button', step.name, step.chapter === chapter ? 'here' : '');
    if (step.chapter === chapter) b.setAttribute('aria-current', 'step');
    b.onclick = () => go(step.chapter);
    nav.append(b);
  });
  return nav;
}

function guessingGame() {
  const box = card('Start by playing the model yourself');
  box.append(
    el('p', 'Read this, then guess the next word. This is the only job a language model has.'),
    el('div', 'bell rings · bell fades · bell rings · bell ___', 'sentence')
  );
  const choices = el('div', undefined, 'row');
  const answer = el('div', undefined, 'reveal');
  answer.setAttribute('aria-live', 'polite');
  ['rings', 'fades', 'banana'].forEach(word => {
    const b = el('button', word, 'chip');
    b.onclick = () => {
      const lead = word === 'rings' ? 'Good guess. ' : word === 'fades' ? 'Possible, but less likely. ' : 'Unlikely: "banana" never appeared. ';
      answer.replaceChildren(el('p', lead + 'After "bell" we saw "rings" 2 times and "fades" 1 time, out of 3.'), splitBar([['rings', 2], ['fades', 1]]),
        el('p', 'You just built a model in your head: look at what came before, and say how likely each next word is. The course does the same thing with code, then does it better.'));
    };
    choices.append(b);
  });
  return add(box, choices, answer);
}

// A bar cut into pieces whose widths match the counts.
function splitBar(parts) {
  const total = parts.reduce((sum, [, n]) => sum + n, 0);
  const bar = el('div', undefined, 'split');
  parts.forEach(([name, n]) => {
    const piece = el('span', name + ' ' + Math.round(n / total * 100) + '%');
    piece.style.flex = n;
    bar.append(piece);
  });
  return bar;
}

function pipeline(go) {
  const box = card('The big picture');
  box.append(el('p', 'Text goes in at the top. A guess about the next word comes out at the bottom. Each box is one chapter. Select a box to open it.'));
  let number = 0;
  for (const stage of stages) {
    const group = add(el('div', undefined, 'stage'), el('h3', stage.name), el('p', stage.note));
    stage.steps.forEach(step => {
      if (number++) group.append(el('div', '↓', 'down'));
      const b = el('button', undefined, 'step');
      const flow = add(el('span', undefined, 'flow'), el('code', step.from), el('span', '→'), el('code', step.to));
      add(b, el('small', 'Chapter ' + (step.chapter + 1)), el('strong', step.name), el('span', step.does), flow);
      b.onclick = () => go(step.chapter);
      group.append(b);
    });
    box.append(group);
  }
  box.append(el('p', 'The diagram follows the flow of ideas. Matrix comes second in the chapter list because later pieces are built from it.', 'aside'));
  return box;
}

function words() {
  const box = card('Five words you will see everywhere');
  const list = el('dl', undefined, 'glossary');
  [
    ['Model', 'A function that takes some text and returns a chance for each possible next word.'],
    ['Token', 'One piece of text the model handles. In this course, a word or a punctuation mark.'],
    ['Probability', 'A chance from 0% to 100%. The chances for all possible next words add up to 100%.'],
    ['Weight', 'An adjustable number inside the model. Changing weights changes the answers.'],
    ['Training', 'Using example text to set those numbers, so the model’s guesses fit the examples better.']
  ].forEach(([term, meaning]) => add(list, el('dt', term), el('dd', meaning)));
  return add(box, list);
}

export function overview(go) {
  const need = card('What you need to know first');
  need.append(el('p', 'You can read a bit of code, and you can add, multiply and divide. That is enough to start. When a new maths idea shows up, you can ask of it: what goes in, what comes out, and why do we need it?'));
  const all = card('See it all working at once');
  const link = el('a', 'Open the full model: ask a question and follow every step');
  link.href = 'playground/index.html';
  add(all, el('p', 'A tiny model that learns in your browser, answers, and shows each calculation on the way. It uses every idea in this course.'), add(el('p'), link));
  const start = el('button', 'Start chapter 1 · Tokenizer', 'run');
  start.onclick = () => go(0);
  return [guessingGame(), pipeline(go), all, words(), need, start];
}
