import {run as embed} from './embedding.mjs';
import {multiply} from './matrix.mjs';
export function softmax(scores) {
  const peak = Math.max(...scores);
  const weights = scores.map(s => Math.exp(s-peak));
  const sum = weights.reduce((a,b) => a+b, 0);
  return weights.map(w => w/sum);
}
export function run(text) {
  const vectors = embed(text);
  // Identity query, key and value projections in this teaching head.
  const weights = vectors.map((query, i) => {
    const scores = vectors.slice(0,i+1).map(key =>
      query.reduce((sum,x,j) => sum+x*key[j],0) / Math.sqrt(query.length));
    return softmax(scores);
  });
  const mixed = weights.map(row => multiply(row,vectors));
  return { weights, mixed, vectors };
}
