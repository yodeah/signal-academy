import {run as tokenize} from './tokenizer.mjs';
import {run as count} from './bigram.mjs';
import {multiply} from './matrix.mjs';
import {run as embed} from './embedding.mjs';
import {run as attend,softmax} from './attention.mjs';
import {run as transform} from './transformer.mjs';
import {fitHead} from './prediction-head.mjs';

export function predict(chapter,text,position,rounds,temperature){
  const {tokens,ids,vocabulary}=tokenize(text);
  if(chapter>=3 && chapter<=5){
    let result;
    if(chapter===5)result=transform(text,position,rounds);
    else {
      const features=chapter===3?embed(text):attend(text).mixed;
      const head=fitHead(features,ids,vocabulary,rounds);
      result={head,probabilities:softmax(multiply(features[position],head))};
    }
    return {vocabulary,probabilities:result.probabilities,matrix:result.head,rows:['x₁','x₂','x₃','x₄'],label:'Fitted output weights · feature × next token'};
  }
  const split=chapter===7?Math.max(1,Math.floor(tokens.length*0.7)):tokens.length;
  const training=tokens.slice(0,split);
  const model=count(training.join(' '),0);
  const labels=model.vocabulary;
  const totals=labels.map(()=>0);
  for(const word of training)totals[labels.indexOf(word)]++;
  function normalize(row){const sum=row.reduce((a,b)=>a+b,0);return row.map(n=>n/sum);}
  // Fall back to the training vocabulary frequencies for unseen contexts.
  const matrix=model.counts.map(row=>normalize(row.some(Boolean)?row:totals));
  const query=labels.map(word=>Number(word===tokens[position]));
  const base=query.some(Boolean)?multiply(query,matrix):normalize(totals);
  const probabilities=chapter===6?normalize(base.map(p=>p**(1/temperature))):base;
  return {vocabulary:labels,probabilities,matrix,rows:labels,label:'Transition probabilities · current token × next token'};
}
