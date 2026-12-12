import {run as tokenize} from './tokenizer.mjs';
export function run(text) {
  const {tokens}=tokenize(text);
  const split=Math.max(1,Math.floor(tokens.length*0.7));
  const rows=new Map(), totals=new Map();
  for(let i=0;i<split;i++){
    const word=tokens[i];
    totals.set(word,(totals.get(word)||0)+1);
    if(i===0)continue;
    const prev=tokens[i-1];
    if(!rows.has(prev))rows.set(prev,new Map());
    const row=rows.get(prev);
    row.set(word,(row.get(word)||0)+1);
  }
  function top(row){return [...row].sort((a,b)=>b[1]-a[1])[0][0];}
  const baseline=top(totals);
  const trials=tokens.slice(split).map((actual,i)=>{
    const context=tokens[split+i-1];
    return {context,actual,predicted:top(rows.get(context)||totals)};
  });
  return {split, baseline,trials};
}
