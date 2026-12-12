import { run as tokenize } from './tokenizer.mjs';
export function run(text, position) {
  const { ids, vocabulary } = tokenize(text);
  const counts = vocabulary.map(() => Array(vocabulary.length).fill(0));
  for (let i = 1; i < ids.length; i++) counts[ids[i-1]][ids[i]]++;
  const row = counts[ids[position]];
  const total = row.reduce((a,b) => a+b, 0);
  return { vocabulary, counts, probabilities: row.map(n => total ? n/total : 0) };
}
