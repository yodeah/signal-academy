import {predict} from './chapters/mini-model.mjs';
import {initPath,chapterResources} from './learning-path.mjs';
import {overview,pipelineStrip} from './overview.mjs';
import * as l1 from './lessons/tokenizer.mjs';
import * as l2 from './lessons/matrix.mjs';
import * as l3 from './lessons/counts.mjs';
import * as l4 from './lessons/embeddings.mjs';
import * as l5 from './lessons/attention.mjs';
import * as l6 from './lessons/transformer.mjs';
import * as l7 from './lessons/decoding.mjs';
import * as l8 from './lessons/evaluation.mjs';
import {run as decode} from './chapters/decoding.mjs';
import { deepDives } from "./deep-dives.mjs";
import * as tok from './chapters/tokenizer.mjs';
import * as matrix from './chapters/matrix.mjs';
import * as bigram from './chapters/bigram.mjs';
import * as embedding from './chapters/embedding.mjs';
import * as attention from './chapters/attention.mjs';
import * as transformer from './chapters/transformer.mjs';

// Title, one-line introduction, workbench title, source files, and how to read the workbench.
const lessons = [
 ['Tokenizer','Computers calculate with numbers, not words. Turn a sentence into numbers, one word at a time.','Build a vocabulary',['tokenizer'],''],
 ['Matrix','The one calculation everything else reuses: multiply, then add.','Route the signal',['matrix'],'Rows of the table are sources, columns are receivers. Each sum underneath goes down one column.'],
 ['Next-word counts','Your first working model: keep a tally of which word follows which.','Count transitions',['bigram','tokenizer'],'Choose a position. The bars show what followed that word. In the table, find the word on the left and read across.'],
 ['Embeddings','Describe each word with a list of numbers, so it can take part in calculations.','Inspect coordinates',['embedding','tokenizer'],'One row per token. The first two columns depend on which word it is, the last two on where it is.'],
 ['Causal attention','Let each word look back at earlier words and take a share from them.','Trace attention',['attention','embedding','matrix','tokenizer'],'Choose a position. The bars show its shares. Each table row adds up to 1, and dashes are future words.'],
 ['Transformer','Assemble the pieces, then let the model learn from its mistakes.','Train the prediction head',['transformer','prediction-head','attention','embedding','matrix','tokenizer'],'Set training passes to 0, then raise it, and watch the bars move from equal chances towards the story.'],
 ['Decoding','Turn a list of chances into one actual word.','Sample a continuation',['decoding','bigram','tokenizer'],'Choose the position of a word that has two different successors, such as the first “bell”. Then move the temperature.'],
 ['Evaluation','Find out whether the model works on text it has not seen.','Evaluate a held-out suffix',['evaluation','tokenizer'],'']
];
const pages=[l1,l2,l3,l4,l5,l6,l7,l8];
const books = {'beacon':'The Last Beacon','lantern':'The Lantern Ferry'};
const stories = Object.fromEntries(await Promise.all(Object.keys(books).map(async k=>{
  const response=await fetch(k+'.txt'); if(!response.ok) throw Error('Story unavailable');
  return [k,await response.text()];
})));
const $=id=>document.getElementById(id);
function el(tag,txt,cls){const node=document.createElement(tag);if(txt!==undefined)node.textContent=txt;if(cls)node.className=cls;return node;}
let chapter=0, book='beacon', tab='lesson', position=0, rounds=4, power=2, previewOpen=false;
function excerpt(){return stories[book].split('\n\n')[1].split(' ').slice(0,22).join(' ');}
// Each chapter starts on a tiny text where its idea is easy to see.
const startingText=()=>pages[chapter].sampleSentence||pages[chapter].sample||excerpt();
let passage='';
let temperature=1;
// The landing page has no workbench, so the tabs stay hidden.
function setupOverview(){
 document.body.style.setProperty('--tint','#ded4ff');
 $('chapter').textContent='START HERE';$('title').textContent='How does a computer guess the next word?';
 $('intro').textContent='Build a tiny language model, one small piece at a time, and see every number on the way.';
 $('strip').replaceChildren();$('lesson').replaceChildren(...overview(navigate));
 $('step').textContent='OVERVIEW';$('next').textContent='Next · '+lessons[0][0];
 [...$('nav').children].forEach((b,i)=>b.classList.toggle('active',i===0));
 showTab('lesson');
}
function setup(){
 document.querySelector('.tabs').hidden=chapter<0;
 if(chapter<0){setupOverview();return;}
 document.body.style.setProperty('--tint',['#ded4ff','#ffdbb0','#b6edda','#fec8dd','#c2e6ff','#f4e69a','#ffccd2','#c9dfaf'][chapter]);
 const data=lessons[chapter]; $('title').textContent=data[0];$('intro').textContent=data[1];
 $('chapter').textContent='CHAPTER '+String(chapter+1).padStart(2,'0')+' / '+String(lessons.length).padStart(2,'0');
 $('strip').replaceChildren(pipelineStrip(chapter,navigate));
 $('labtitle').textContent=data[2];passage=startingText();
 $('lesson').replaceChildren(...pages[chapter].lesson());
 const [topic, ...paragraphs] = deepDives[data[3][0]];
 const dive = el('details', undefined, 'deep-dive');
 dive.append(el('summary', 'Optional deep dive · '+topic));
 for (const paragraph of paragraphs) dive.append(el('p', paragraph));
 const launch=el('button','Open workbench','run');launch.onclick=()=>{showTab('lab');$('lab').scrollIntoView({block:'start'});};
 $('lesson').append(dive,launch,chapterResources(chapter));
 $('step').textContent=(chapter+1)+' OF '+lessons.length;$('next').textContent=chapter===lessons.length-1?'Back to the overview':'Next · '+lessons[chapter+1][0];
 [...$('nav').children].forEach((b,i)=>b.classList.toggle('active',i===chapter+1));
 const inputs=$('inputs');inputs.replaceChildren();
 function control(name,node,id){const label=el('label',name);label.htmlFor=id;node.id=id;inputs.append(label,node);}
 function slider(name,value,max,id,change){const s=el('input');s.type='range';s.min=0;s.max=max;s.value=value;control(name+' · '+value,s,id);s.oninput=()=>{change(+s.value);s.previousSibling.textContent=name+' · '+s.value;render();};}
 if(chapter===1){slider('Source A power',power,8,'power',v=>power=v);}
 if(chapter!==1){
 const select=el('select');for(const [k,v] of Object.entries(books)){const o=el('option',v);o.value=k;select.append(o);}select.value=book;control('Story',select,'book');
 select.onchange=()=>{book=select.value;passage=excerpt();area.value=passage;position=0;render();if(tab==='files')files();};
 const area=el('textarea');area.value=passage;area.maxLength=800;control('Text to run · first 32 tokens used',area,'passage');area.oninput=()=>{passage=area.value;position=0;$('output').replaceChildren(el('p','Press Run to update the result.'));};
 const load=el('button','Use the story chosen above','chip');load.onclick=()=>{passage=excerpt();area.value=passage;position=0;render();};inputs.append(load);
 if(chapter===6)slider('Temperature in tenths',temperature*10,30,'temperature',v=>temperature=v/10);
 if(chapter===6)$('temperature').min=1;
 if(chapter>=3 && chapter<=5)slider(chapter===5?'Training passes':'Training passes (only for the preview at the bottom)',rounds,12,'rounds',v=>rounds=v);
 }
 render();showTab(tab);
}
function grid(rows,cols,values){const scroll=el('div',undefined,'scroll');const table=el('table');const head=el('tr');head.append(el('th',''));cols.forEach(c=>head.append(el('th',c)));table.append(head);
 rows.forEach((name,i)=>{const tr=el('tr');tr.append(el('th',name));cols.forEach((_,j)=>{const v=values[i]?.[j];const cell=el('td',v===undefined?'—':Number.isInteger(v)?v:v.toFixed(2));cell.style.background=v===undefined?'transparent':'rgba(100,205,153,'+(0.09+0.46*Math.min(Math.abs(v),1))+')';tr.append(cell);});table.append(tr);});scroll.append(table);return scroll;}
function bars(names,weights){const box=el('div');names.map((name,i)=>[name,weights[i]]).sort((a,b)=>b[1]-a[1]).slice(0,6).forEach(([name,w])=>{const row=el('div',undefined,'bar'),track=el('div',undefined,'track'),fill=el('div',undefined,'fill');fill.style.width=w*100+'%';track.append(fill);row.append(el('span',name),track,el('span',(w*100).toFixed(1)+'%'));box.append(row);});return box;}
function render(){if(chapter<0)return;const out=$('output');out.replaceChildren();
 if(lessons[chapter][4])out.append(el('p','How to read this: '+lessons[chapter][4],'howto'));
 if(chapter===1){const r=matrix.run(power);out.append(grid(['A','B'],['Receiver 1','Receiver 2'],r.weights),el('p',power+' × 2 + 1 × 1 = '+r.output[0]+'　•　'+power+' × 1 + 1 × 3 = '+r.output[1]));return;}
 const text=tok.words(passage).slice(0,32).join(' ');const {tokens,ids,vocabulary}=tok.run(text);if(!tokens.length){out.append(el('p','Enter a few words to run the lab.'));return;}
 if(chapter===0){out.append(...l1.output(text));return;}
 if(chapter===7){out.append(...l8.report(text));return;}
 position=Math.min(position,tokens.length-1);
 {const sel=el('select');const lab=el('label','Inspect a position');lab.htmlFor='position';sel.id='position';tokens.forEach((w,i)=>{const o=el('option',i+' · '+w);o.value=i;sel.append(o);});sel.value=position;sel.onchange=()=>{position=+sel.value;render();$('position').focus();};out.append(lab,sel);}
 const model=predict(chapter,text,position,rounds,temperature);
 const mini=el('section',undefined,'mini-model');
 const sample=el('button','Sample next token','chip'),answer=el('output');
 function draw(){
   let ticket=Math.random();
   let index=model.probabilities.findIndex(p=>(ticket-=p)<0);
   if(index<0)index=model.probabilities.findLastIndex(p=>p>0);
   answer.textContent=tokens[position]+' → '+model.vocabulary[index];
 }
 sample.onclick=draw;draw();
 mini.append(el('h3','Test the next-token model'),el('p',chapter>=3&&chapter<=5?'Fit an output matrix to the story, then sample from the predicted shares at the selected position.':'The selected token activates its transition row. A missing row uses the story’s training frequencies.'),sample,answer,bars(model.vocabulary,model.probabilities));
 const weights=el('details');weights.append(el('summary',model.label),grid(model.rows,model.vocabulary,model.matrix));mini.append(weights);
 // The next-word model is a later idea, so it stays folded at the bottom.
 const preview=el('details',undefined,'preview');preview.open=previewOpen;preview.ontoggle=()=>{if(preview.isConnected)previewOpen=preview.open;};
 preview.append(el('summary',chapter===6?'Sample over and over at this temperature':'See where this is heading: predict the next word'),mini);
 if(chapter===2){const r=bigram.run(text,position);out.append(el('p','Next word after “'+tokens[position]+'”'),bars(vocabulary,r.probabilities),el('p','Transition counts · rows lead to columns'),grid(vocabulary,vocabulary,r.counts));}
 if(chapter===3)out.append(grid(tokens,['Word 1','Word 2','Position 1','Position 2'],embedding.run(text)));
 if(chapter===4){const r=attention.run(text);out.append(el('p','Connections from position '+position+' to visible positions'),bars(tokens.slice(0,position+1).map((w,i)=>i+' · '+w),r.weights[position]),el('p','Attention matrix · dashes mark future positions'),grid(tokens,tokens,r.weights));}
 if(chapter===5){const r=transformer.run(text,position,rounds);out.append(el('p','Top next-word predictions'),bars(vocabulary,r.probabilities),el('p','Learned output matrix · coordinates × vocabulary'),grid(['1','2','3','4'],vocabulary,r.head));}
 if(chapter===6){const r=decode(text,position,temperature);out.append(el('p','Temperature '+temperature+' · fixed draw 0.5'),bars(r.vocabulary,r.adjusted),el('p',r.word?'Sampled token · '+r.word:'No successor observed at this position.'));}
 out.append(preview);
}
let sourceRequest=0;
function files(){if(chapter<0)return;const list=$('filelist');list.replaceChildren();const paths=[...new Set([...lessons[chapter][3],'mini-model','prediction-head','tokenizer','bigram','matrix','embedding','attention','transformer'].map(n=>'chapters/'+n+'.mjs')),book+'.txt'];for(const path of paths){const b=el('button',path.split('/').pop(),'chip');list.append(b);b.onclick=async()=>{const req=++sourceRequest;[...list.children].forEach(x=>x.classList.toggle('active',x===b));const r=await fetch(path);const code=await r.text();if(req===sourceRequest)$('source').textContent=r.ok?code:'Unable to load source.';};}list.firstChild.click();}
function showTab(t){tab=t;document.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===t));$('lesson').hidden=t!=='lesson';$('lab').hidden=t!=='lab';$('files').hidden=t!=='files';if(t==='files')files();}
function navigate(i){location.hash='chapter-'+(i+1);}
function route(){chapter=Number(location.hash.match(/^#chapter-([1-8])$/)?.[1]||0)-1;previewOpen=false;tab='lesson';position=0;setup();$('picker').open=false;window.scrollTo(0,0);}
function goOverview(){location.hash='overview';}
{const b=el('button');b.append(el('small','00'),el('span','Overview'));b.onclick=()=>{$('picker').open=false;goOverview();};$('nav').append(b);}
lessons.forEach((l,i)=>{const b=el('button');b.append(el('small',String(i+1).padStart(2,'0')),el('span',l[0]));b.onclick=()=>{$('picker').open=false;navigate(i);};$('nav').append(b);});
$('run').onclick=render;$('next').onclick=()=>chapter===lessons.length-1?goOverview():navigate(chapter+1);document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>showTab(b.dataset.tab));window.onhashchange=route;initPath(lessons.map(l=>l[0]),navigate);route();
