import {softmax} from './attention.mjs';
import {multiply} from './matrix.mjs';
export function fitHead(features, ids, vocabulary, rounds) {
  const head = Array.from({length:features[0].length}, () => vocabulary.map(() => 0));
  for (let epoch=0; epoch<rounds; epoch++) {
    for (let i=0; i<ids.length-1; i++) {
      const probs = softmax(multiply(features[i],head));
      for (let j=0; j<head.length; j++) {
        for (let k=0; k<vocabulary.length; k++) {
          const error = Number(ids[i+1]===k)-probs[k];
          head[j][k] += 0.04*features[i][j]*error;
        }
      }
    }
  }
  return head;
}
