import {fitHead} from './prediction-head.mjs';
import {run as attend, softmax} from './attention.mjs';
import {run as tokenize} from './tokenizer.mjs';
import {multiply} from './matrix.mjs';
function normalize(row) {
  const mean = row.reduce((a,b) => a+b,0)/row.length;
  const variance = row.reduce((sum,x) => sum+(x-mean)**2,0)/row.length;
  return row.map(x => (x-mean)/Math.sqrt(variance+0.00001));
}
// One token through the block. Every in-between list is returned so it can be inspected.
export function block(vector, mixed) {
  const added = mixed.map((v,j) => v+vector[j]);          // add the original back
  const x = normalize(added);                              // re-centre and rescale
  const hidden = multiply(x, [[1,-1],[0,1],[1,0],[-1,1]]).map(v => Math.max(0,v));
  const delta = multiply(hidden, [[1,0,-1,0],[0,1,0,-1]]); // back to four numbers
  const features = normalize(x.map((v,j) => v+delta[j]));  // add back, rescale again
  return { vector, mixed, added, x, hidden, delta, features };
}
export function run(text, position, rounds) {
  const {ids,vocabulary} = tokenize(text);
  const {vectors,mixed} = attend(text);
  const features = mixed.map((row,i) => block(vectors[i], row).features);
  const head = fitHead(features, ids, vocabulary, rounds);
  return {vocabulary, probabilities:softmax(multiply(features[position],head)), head};
}
