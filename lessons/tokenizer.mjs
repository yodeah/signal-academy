import {el, add, card, problem, analogy, steps, code, recap, table, textBox, live} from './kit.mjs';
import {run, words} from '../chapters/tokenizer.mjs';

export const sampleSentence = 'The bell rings. The bell fades.';
function chip(word, id) {
  const node = el('span', word, 'tok');
  node.style.setProperty('--h', id === undefined ? 260 : (id * 67 + 40) % 360);
  if (id !== undefined) node.append(el('small', 'ID ' + id));
  return node;
}
const chips = (tokens, ids) => add(el('div', undefined, 'toks'), ...tokens.map((t, i) => chip(t, ids[i])));
// The lookup table. `count` limits it to the entries created so far.
const vocabTable = (vocabulary, count = vocabulary.length, current = -1) =>
  table(['ID', 'word'], vocabulary.slice(0, count).map((word, id) => [id, word]), current);

// Walks the tokenizer one token at a time so the vocabulary visibly grows.
function machine() {
  const box = card('Watch it happen, one word at a time');
  const back = el('button', 'Back', 'chip'), next = el('button', 'Next word', 'run'), all = el('button', 'Show all', 'chip');
  const view = el('div'), say = live('say');
  let sentence = sampleSentence, step = 0;
  function draw() {
    const {tokens, vocabulary, ids} = run(sentence);
    step = Math.min(step, tokens.length);
    const current = step - 1;
    // IDs are handed out in order, so the table size is the largest ID so far plus one.
    const size = step ? Math.max(...ids.slice(0, step)) + 1 : 0;
    const text = add(el('div', undefined, 'toks'), ...tokens.map((word, i) => {
      const node = chip(word, i < step ? ids[i] : undefined);
      if (i >= step) node.classList.add('todo');
      if (i === current) node.classList.add('now');
      return node;
    }));
    view.replaceChildren(el('h4', '1 · The sentence, cut into tokens'), text,
      add(el('div', undefined, 'two'),
        add(el('div'), el('h4', '2 · The vocabulary (lookup table)'), vocabTable(vocabulary, size, current >= 0 ? ids[current] : -1)),
        add(el('div'), el('h4', '3 · The output: a list of numbers'), el('code', '[' + ids.slice(0, step).join(', ') + ']', 'ids'))));
    if (!tokens.length) say.textContent = 'Type a few words to begin.';
    else if (!step) say.textContent = 'The table is empty. Press “Next word” to read the first token.';
    else if (ids.indexOf(ids[current]) === current) say.textContent = '“' + tokens[current] + '” is new. Give it the next free number, ' + ids[current] + ', and write it in the table.';
    else say.textContent = '“' + tokens[current] + '” is already in the table. Reuse its number, ' + ids[current] + '. The table does not grow.';
    if (step && step === tokens.length) say.textContent += ' Done: ' + tokens.length + ' tokens, ' + vocabulary.length + ' table entries.';
    back.disabled = step === 0;
    next.disabled = all.disabled = step >= tokens.length;
  }
  back.onclick = () => { step--; draw(); };
  next.onclick = () => { step++; draw(); };
  all.onclick = () => { step = words(sentence).length; draw(); };
  add(box, textBox('Sentence (edit it to try your own)', sentence, v => { sentence = v; step = 0; draw(); }),
    add(el('div', undefined, 'row'), back, next, all), say, view);
  draw();
  return box;
}

function numbers() {
  const {tokens, vocabulary, ids} = run(sampleSentence);
  return steps([
    ['Start with text', 'Just a string of characters.', '"' + sampleSentence + '"'],
    ['Make it lowercase', '“The” and “the” should count as one word.', '"' + sampleSentence.toLowerCase() + '"'],
    ['Cut it into tokens', 'Spaces separate words and are thrown away. Each punctuation mark becomes its own token.', chips(tokens, ids)],
    ['Collect the different ones', 'Keep the first appearance of each. Their positions in this list are the IDs, counting from 0.', vocabTable(vocabulary)],
    ['Replace every token with its ID', tokens.length + ' tokens in, ' + ids.length + ' numbers out.', '[' + ids.join(', ') + ']'],
    ['Decode: look each ID up again', 'We get the tokens back. The capital letters and exact spacing are gone, because we threw them away.', ids.map(id => vocabulary[id]).join(' ')]
  ]);
}

function sizes() {
  const box = card('Words are only one choice of token');
  box.append(el('p', 'A token can be any piece you like, as long as you number the pieces consistently. The project’s command-line model uses single characters. This course uses words because they are easier to watch. Large AI models usually use word pieces, so a rare word can be built from common parts.'));
  box.append(add(el('div', undefined, 'sizes'),
    ...[['Characters', ['b', 'e', 'l', 'l', 's']], ['Pieces (one possible split)', ['bell', 's']], ['Words', ['bells']]].map(([name, parts]) =>
      add(el('div'), el('small', name), add(el('div', undefined, 'toks'), ...parts.map(p => chip(p)))))));
  return box;
}

export function lesson() {
  return [
    problem('A model is built out of arithmetic: it multiplies and adds. You cannot multiply the word “bell” by 2.',
      'So before anything else can happen, every piece of text has to become a number. We also need to turn numbers back into text, so we can read what the model says.'),
    analogy(['Think of a coat check. You hand over a coat and get ticket number 0. The attendant writes down which coat has which number. Later, the number gets you the same coat back.',
      'A tokenizer does this with words. The one difference: the same word always gets the same ticket.'],
      [['Token', 'One piece of text. Here: a word or a punctuation mark.'], ['Vocabulary', 'The list of every different token seen, each with its number. This is the attendant’s notebook.'],
       ['ID', 'The number given to a token.'], ['Encode / decode', 'Encode turns text into IDs. Decode turns IDs back into text.']]),
    machine(), numbers(),
    code('tokenizer.mjs', [['match(…)', 'Finds either a run of letters and digits, or one single other character that is not a space.'],
      ['new Set(tokens)', 'Removes repeats and keeps first-appearance order.'], ['new Map(…)', 'The lookup table: give it a word, get its ID.'],
      ['tokens.map(…)', 'Encodes the sentence, one token at a time.']]),
    sizes(),
    add(card('Easy things to get wrong'), ...[
      ['“Is word 4 bigger or more important than word 1?”', 'No. An ID is a name tag, like a jersey number. It carries no meaning or size. Chapter 4 gives words numbers that can be calculated with.'],
      ['“Is the ID for “bell” always the same?”', 'Only within one vocabulary. Put another word in front and “bell” gets a different number. A saved model must keep its vocabulary, or its numbers mean nothing.'],
      ['“What about a word that is not in the table?”', 'This lab builds a fresh table from whatever you type, so it never happens here. A trained model has a fixed table. It needs a fallback, such as an “unknown” token or smaller pieces.']
    ].map(([q, a]) => add(el('div', undefined, 'confusion'), el('strong', q), el('p', a)))),
    recap(['Models calculate with numbers, so text has to become numbers first.', 'A tokenizer cuts text into tokens and gives each different token an ID.',
      'The vocabulary is the table that connects the two, in both directions.', 'IDs are labels. They say which token, not what it means.'],
      'Next, you need one calculation that later chapters keep reusing: multiplying by a table of weights.',
      ['how many different IDs does “The signal. The signal.” need?', 'Three: “the”, “signal” and “.”. Lowercasing makes both “The”s the same.'])
  ];
}

// The workbench shows only what this chapter teaches.
export function output(text) {
  const {tokens, vocabulary, ids} = run(text);
  return [
    el('p', tokens.length + ' tokens · ' + vocabulary.length + ' vocabulary entries. Matching colours mean the same ID.'),
    chips(tokens, ids),
    el('h4', 'Encoded'), el('code', '[' + ids.join(', ') + ']', 'ids'),
    el('h4', 'Decoded back'), el('code', ids.map(id => vocabulary[id]).join(' '), 'ids'),
    el('h4', 'Vocabulary'), vocabTable(vocabulary)
  ];
}
