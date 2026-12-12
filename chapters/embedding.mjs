import { run as tokenize } from './tokenizer.mjs';
// Fixed starter coordinates make every run reproducible.
export function vector(id, position) {
  return [Math.sin(id+1), Math.cos(id+1), Math.sin(position+1), Math.cos(position+1)];
}
export function run(text) {
  const { ids } = tokenize(text);
  return ids.map(vector);
}
