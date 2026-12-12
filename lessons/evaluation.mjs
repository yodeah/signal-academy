import {el, add, card, problem, analogy, steps, code, confusions, recap, table, bar, textBox, live} from './kit.mjs';
import {run as evaluate} from '../chapters/evaluation.mjs';
import {run as tokenize} from '../chapters/tokenizer.mjs';

export const sample = 'bell rings bell fades bell rings bell fades bell rings';

export function report(text) {
  const r = evaluate(text), {tokens} = tokenize(text);
  if (!r.trials.length) return [el('p', 'Enter at least two tokens to create a test part.')];
  const n = r.trials.length;
  const right = r.trials.filter(t => t.predicted === t.actual).length;
  const base = r.trials.filter(t => t.actual === r.baseline).length;
  const strip = add(el('div', undefined, 'toks'), ...tokens.map((word, i) => {
    const trial = r.trials[i - r.split];
    const good = trial && trial.predicted === trial.actual;
    const node = el('span', word, 'tok ' + (trial ? (good ? 'right' : 'wrong') : 'studied'));
    node.append(el('small', trial ? (good ? '✓ right' : '✗ said ' + trial.predicted) : 'study'));
    return node;
  }));
  return [
    el('p', `${r.split} words to learn from, ${n} hidden words to test on.`), strip,
    el('h4', 'Score on the hidden words'),
    bar(`Model ${right}/${n}`, right / n), bar(`Always “${r.baseline}” ${base}/${n}`, base / n),
    table(['the model saw', 'it guessed', 'the truth'], r.trials.map(t => [t.context, t.predicted, t.actual]))
  ];
}

function exam() {
  const box = card('Give the model an exam');
  box.append(el('p', 'Plain words are study material. Words marked ✓ or ✗ were hidden while the model learned. Edit the text and watch the scores.'));
  const out = el('div'), say = live('say');
  const draw = text => out.replaceChildren(...report(text));
  add(box, textBox('Text', sample, draw), say, out);
  draw(sample);
  return box;
}

export function lesson() {
  return [
    problem('A model can look brilliant on the text it learned from, simply because it remembers it. That tells you nothing about new text.',
      'To measure it fairly, hide part of the text before training, then test on the hidden part.'),
    analogy(['A student who has seen the exam questions in advance can score full marks without understanding anything. A fair exam uses questions they have not seen.',
      'And a score needs a comparison. On a true/false quiz, 50% is no better than a coin.'],
      [['Training set', 'The text the model learns from.'], ['Test set (held-out)', 'Text kept aside and used only for scoring.'],
       ['Accuracy', 'The fraction of guesses that were exactly right.'], ['Baseline', 'A deliberately dumb method to beat. Here: always guess the most common training word.'],
       ['Leakage', 'Test information sneaking into training, which makes scores look better than they are.']]),
    exam(),
    steps([
      ['Cut the text 70 / 30', 'Ten words: the first seven to learn from, the last three hidden.', 'bell rings bell fades bell rings bell  |  fades bell rings'],
      ['Count pairs in the first part only', 'After “bell”: rings twice, fades once. After “rings” and “fades”: bell.', 'bell → rings   rings → bell   fades → bell'],
      ['Guess each hidden word', 'Always from the true previous word.', table(['previous', 'guess', 'truth', ''], [['bell', 'rings', 'fades', '✗'], ['fades', 'bell', 'bell', '✓'], ['bell', 'rings', 'rings', '✓']])],
      ['Score it', 'Two out of three.', 'model 2/3'],
      ['Score the baseline', '“bell” is the most common training word. Guessing it every time gets one right.', 'baseline 1/3  →  the model beats it']
    ]),
    code('evaluation.mjs', [['split', 'Where to cut: 70% of the tokens, rounded down.'], ['rows / totals', 'Counts built only from before the cut.'],
      ['rows.get(context)||totals', 'If the previous word was never seen, fall back to the most common word.']]),
    confusions([
      ['“I will tune the settings until the test score is high.”', 'Then the test set has influenced the model and is no longer unseen. Tune on a third slice, the validation set, and use the test set once at the end.'],
      ['“2 out of 3 is 67%, so the model is 67% accurate.”', 'Three questions are far too few. One different answer moves the score by 33 points.'],
      ['“Accuracy is all that matters.”', 'It only checks the top guess. Loss (chapter 6) also asks how much chance the right word was given.']
    ]),
    recap(['Test on text that was not used for training.', 'Compare against a simple baseline.', 'Small tests give noisy scores.'],
      'That is the whole pipeline: text to numbers, a model that predicts, a way to pick words and a way to check it. Open the overview again and every box should now mean something.',
      ['why keep the test part out of the count table?', 'Counting it would leak the answers into the model and inflate the score.'])
  ];
}
