import {checks, placement, readings, guides, prerequisites} from './curriculum.mjs';

function item(tag,text,cls){const node=document.createElement(tag);node.textContent=text;if(cls)node.className=cls;return node;}
function action(text,fn){const b=item('button',text,'chip');b.onclick=fn;return b;}
function load(){try{const data=JSON.parse(localStorage.getItem('signal-placement-v1'));return Array.isArray(data)&&data.length<=8&&data.every(x=>typeof x==='boolean')?data:[];}catch{return [];}}
let answers=load();
function save(){try{localStorage.setItem('signal-placement-v1',JSON.stringify(answers));}catch{/* Session progress remains available. */}}
const dialog=document.querySelector('#path-dialog'), body=document.querySelector('#path-body');
let names,go;
function screen(title){body.replaceChildren(item('h2',title));body.firstChild.tabIndex=-1;body.firstChild.focus();}
function visit(id){dialog.close();go(id);}
function start(view){if(!dialog.open)dialog.showModal();view();}
function quiz(){
 if(answers.length===placement.length){results();return;}
 const index=answers.length,[q,opts,right,why]=placement[index];
 screen('Find your starting point');
 body.append(item('small','QUESTION '+(index+1)+' / '+placement.length+' · '+names[index]),item('h3',q));
 const choices=item('div','','choices');body.append(choices);
 function submit(n){
   choices.querySelectorAll('button').forEach(b=>b.disabled=true);
   answers.push(n===right);save();updateBanner();
   const feedback=item('p',(n===right?'Correct. ':n===-1?'Worth exploring. ':'Review this idea. ')+why);
   feedback.setAttribute('role','status');body.append(feedback);
   const next=action(index===7?'See my path':'Next question',quiz);body.append(next);next.focus();
 }
 [...opts,'I’m not sure yet'].forEach((opt,i)=>choices.append(action(opt,()=>submit(i===opts.length?-1:i))));
}
function results(){
 screen('Your learning path');
 const gaps=names.map((_,i)=>i).filter(i=>!answers[i]);
 body.append(item('p',gaps.length?'Start with the first suggested chapter. Earlier chapters in this list cover prerequisites for later ones.':'You answered every placement question correctly. Try the transformer workbench or review any concept on the map.'));
 for(let i=0;i<names.length;i++){const row=item('div','','path-row');row.append(action(names[i],()=>visit(i)),item('span',answers[i]?'Answered correctly':'Suggested review'));body.append(row);}
 body.append(action('Start '+names[gaps[0]??5],()=>visit(gaps[0]??5)),action('View concept map',map),action('Retake placement',()=>{answers=[];save();updateBanner();quiz();}));
}
function updateBanner(){const b=document.querySelector('#placement');b.previousElementSibling.hidden=answers.length>0;b.textContent=answers.length===8?'My learning path':answers.length?'Resume placement quiz':'Find my starting point';}
function map(){
 screen('Concept map');body.append(item('p','Explore the building blocks of a chapter. Each branch below a concept shows a prerequisite. Choose a concept to open its lesson.'));
 const label=item('label','Explore prerequisites for');label.htmlFor='map-goal';
 const select=item('select','');select.id='map-goal';names.forEach((name,i)=>{const o=item('option',name);o.value=i;select.append(o);});select.value='5';
 const tree=item('div','','tree');function branch(i){const li=item('li','');li.append(action(names[i],()=>visit(i)));if(prerequisites[i].length){const ul=item('ul','');prerequisites[i].forEach(p=>ul.append(branch(p)));li.append(ul);}return li;}
 function draw(){const root=item('ul','');root.append(branch(+select.value));tree.replaceChildren(root);if(!prerequisites[+select.value].length)tree.append(item('p','Foundation chapter. You can start here.'));}
 select.onchange=draw;body.append(label,select,tree);draw();
}
export function initPath(titles,navigate){names=titles;go=navigate;document.querySelector('#placement').onclick=()=>start(quiz);document.querySelector('#concept-map').onclick=()=>start(map);document.querySelector('#close-path').onclick=()=>dialog.close();updateBanner();}
export function chapterResources(i){
 const section=item('section','','resources');
 const deps=prerequisites[i];section.append(item('h3',deps.length?'Builds on':'Foundation chapter'));
 deps.forEach(p=>section.append(action(names[p],()=>go(p))));
 section.append(item('h3','Check your understanding'));
 const score=item('p','0 of 2 correct');score.setAttribute('aria-live','polite');const correct=new Set();
 checks[i].forEach(([q,opts,right,why],n)=>{
   const group=item('fieldset',''),legend=item('legend',q),feedback=item('p','');feedback.setAttribute('aria-live','polite');group.append(legend);
   opts.forEach((opt,j)=>{const b=action(opt,()=>{b.disabled=true;if(j===right){correct.add(n);group.querySelectorAll('button').forEach(x=>x.disabled=true);feedback.textContent='Correct. '+why;}else feedback.textContent='Not quite. Try another answer. The step-by-step section above shows how to work it out.';score.textContent=correct.size+' of 2 correct';});group.append(b);});group.append(feedback);section.append(group);
 });section.append(score);
 const [title,authors,url,note]=readings[i],link=item('a',title);link.href=url;link.target='_blank';link.rel='noopener noreferrer';
 section.append(item('h3','Read the paper'),item('p',note),link,item('p',authors));
 const [guide,href,goal]=guides[i],extra=item('a',guide);extra.href=href;extra.target='_blank';extra.rel='noopener noreferrer';
 const more=item('details','');more.append(item('summary','Further reading'),item('p',goal),extra);section.append(more);return section;
}
