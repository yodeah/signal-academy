import {run as count} from './bigram.mjs';
export function run(text, position, temperature=1, draw=0.5) {
  const {vocabulary,probabilities} = count(text,position);
  const weights = probabilities.map(p => p ** (1/temperature));
  const sum = weights.reduce((a,b)=>a+b,0);
  const adjusted = weights.map(w=>sum ? w/sum : 0);
  let cumulative=0;
  const pick=adjusted.findIndex(p=>(cumulative+=p)>draw);
  return {vocabulary,adjusted,word:vocabulary[pick]};
}
