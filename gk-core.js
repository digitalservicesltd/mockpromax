'use strict';
// Keep study progress separate from scored mock attempts. A PYQ has one source ID everywhere.
function createGK(db){
 const {items,units,topics}=db.gk;
 const source=Object.fromEntries(db.index.filter(r=>r.section===db.subjects[1]).map(r=>[r.id,r]));
 const cards=Object.create(null);
 const ids=units.flatMap(u=>u.ids),extra=units.map(u=>u.bonus),all=ids.concat(extra);
 const shifts=[...new Set(Object.values(source).map(r=>r.shift))];
 for(const id of all){
  const r=source[id],item=items[id],u=units[item.unit],raw=db.pyq[id];
  const a=r&&(raw.en||raw.a);
  cards[id]={...item,id,topic:u.topic,r,label:item.label||(r?r.micro:u.title),
   s:r?a[0]:item.s,o:r?a.slice(1,5):item.o,key:r?r.key-1:item.key};
 }
 const clarified=Object.keys(db.gk.clarified||{});
 for(const id of clarified){
  const item=db.gk.clarified[id];
  cards[id]={...item,id,topic:units[item.unit].topic};
 }
 all.push(...clarified);
 const guide=db.gk.guide||[],recall=[],pairs=[],sets=[];
 // Construct each question once. Stable keys and option order keep saved answers meaningful.
 guide.forEach((chapter,unit)=>{
  const u=units[unit],seen=new Set(u.ids.map(k=>cards[k].r.shift));
  chapter.shifts=seen.size;
  chapter.keys=[];
  chapter.sets.forEach((t,n)=>{
   const prefix='G'+(unit+1)+'-'+(n+1)+'-';
   const add=(suffix,kind,s,o,key,why,contrast)=>{
    const id=prefix+suffix;
    const c=cards[id]={id,unit,added:t.added,links:t.links,kind,s,o,key,why,contrast,topic:u.topic,set:n,label:t.label,cue:chapter.h};
    if(/\b202[4-7]\b/.test(s+' '+o.join(' ')+' '+t.rule))c.dated=true;
    (kind==='pair'?pairs:recall).push(id);
    chapter.keys.push(id);t.keys.push(id)
   };
   t.keys=[];
   t.rows.forEach(([a,b],j)=>{
    const order=t.choices[j];
    add(j+1,'recall','Identify the correct match ('+t.title+').\n'+b,order.map(x=>t.rows[x][0]),order.indexOf(j),
     a+' — '+b+'. '+t.rule,order.filter(x=>x!==j).map(x=>t.rows[x]))
   });
   const [a,b,x,y]=t.match,I=a===x,II=b===y;
   const line=(i,j)=>t.rows[i][0]+' — '+t.rows[j][1];
   add('M','pair','Which pairs are correctly matched? ('+t.title+')\nI. '+line(a,x)+'\nII. '+line(b,y),
    ['I only','II only','Both I and II','Neither I nor II'],I?(II?2:0):(II?1:3),
    'I '+(I?'is correct.':'should read '+line(a,a)+'.')+' II '+(II?'is correct.':'should read '+line(b,b)+'.')+' '+t.rule,
    [...new Set([a,b,x,y])].map(j=>t.rows[j]));
   sets.push(t)
  })
 });
 const expanded=recall.concat(pairs);
 all.push(...expanded);
 const route=guide.map((_,i)=>i).sort((a,b)=>guide[b].shifts-guide[a].shifts||units[b].ids.length-units[a].ids.length||a-b);
 function batch(g,list,count=10,now=Date.now()){
  const eligible=list.filter(k=>!cards[k].note);
  const due=subset(g,'due',eligible,now).sort((a,b)=>g.log[a].due-g.log[b].due);
  const fresh=subset(g,'unread',eligible);
  return [...new Set([...due.slice(0,Math.ceil(count/2)),...fresh,...due,...priority(g,eligible,now)])].slice(0,count)
 }
 function drills(g){
  // Alternate lessons. Prioritise previously unseen prompts from the most widely tested themes.
  const line=route.map(i=>guide[i].keys.filter(k=>!g.log[k]));
  const fresh=[];
  for(let j=0;j<Math.max(0,...line.map(a=>a.length));j++)for(const l of line)if(l[j])fresh.push(l[j]);
  return fresh
 }

 const groups=topics.map((t,i)=>{
  const list=ids.filter(k=>cards[k].topic===i);
  return {...t,ids:list,counts:shifts.map(s=>list.filter(k=>cards[k].r.shift===s).length)}
 });
 const clean=()=>({log:{},stars:{},notes:{},tests:[],run:null});
 const valid=k=>typeof k==='string'&&!!cards[k];
 const numeric=n=>Number.isSafeInteger(n)&&n>=0;
 const dict=o=>o&&typeof o==='object'&&!Array.isArray(o);
 const known=o=>dict(o)&&Object.keys(o).every(valid);
 const choice=n=>Number.isInteger(n)&&n>=-1&&n<=3;
 function validate(g){
  const fail=()=>{throw Error('Invalid GK records')};
  if(!dict(g)||![g.log,g.stars,g.notes].every(known)||!Array.isArray(g.tests))fail();
  if(Object.values(g.stars).some(v=>v!==true)||Object.values(g.notes).some(s=>typeof s!=='string'||s.length>500))fail();
  for(const [id,x]of Object.entries(g.log)){
   if(!dict(x)||![x.n,x.ok,x.streak,x.at,x.due,x.ms].every(numeric)||x.ok>x.n||x.streak>x.ok||!choice(x.last)||x.due>8640000000000000||x.at>8640000000000000)fail();
   if(cards[id].note&&(x.n||x.due))fail()
  }
  function checkRun(t,finished){
   if(!dict(t)||t.mode!==undefined&&t.mode!=='guide')fail();
   if(!numeric(t.at)||t.at>8640000000000000||!Array.isArray(t.keys)||t.keys.length!==20||new Set(t.keys).size!==20||t.keys.some(k=>!valid(k)||cards[k].note||(t.mode==='guide'?!cards[k].kind:!cards[k].r)))fail();
   if(!Array.isArray(t.picks)||t.picks.length!==20||!t.picks.every(choice)||!Array.isArray(t.ms)||t.ms.length!==20||!t.ms.every(numeric))fail();
   if(!numeric(t.pos)||t.pos>19||finished&&(!numeric(t.end)||t.end>8640000000000000))fail()
  }
  if(g.run!==null)checkRun(g.run,false);
  g.tests.forEach(t=>checkRun(t,true));
  return g
 }
 function erase(g,fields){
  if(fields.includes('gkProgress'))g.log={};
  if(fields.includes('gkStars'))g.stars={};
  if(fields.includes('gkNotes'))g.notes={};
  if(fields.includes('gkTests'))g.tests=[];
  if(fields.includes('gkRun'))g.run=null
 }
 const midnight=time=>{const day=new Date(time);day.setHours(0,0,0,0);return day};
 function record(g,id,ans,ms=0,now=Date.now()){
  if(!valid(id)||!choice(ans)||!numeric(ms))throw Error('Invalid GK answer');
  const q=cards[id],old=g.log[id]||{n:0,ok:0,streak:0,ms:0};
  const x=g.log[id]={...old,at:now,last:ans,ms:old.ms+ms,due:0};
  if(q.note)return;
  x.n++;
  if(ans===q.key){
   x.ok++;
   // A same-day re-read cannot push the next review farther into the future.
   if(old.streak&&old.due>now){x.due=old.due;return}
   x.streak++;
   const date=midnight(now);
   date.setDate(date.getDate()+[1,3,7,14][Math.min(x.streak-1,3)]);
   x.due=date.getTime()
  }else{x.streak=0;x.due=now}
 }
 function subset(g,kind,list=all,now=Date.now()){
  return list.filter(k=>{
   const x=g.log[k],q=cards[k];
   if(kind==='unread')return !x;
   if(kind==='saved')return !!g.stars[k];
   if(kind==='notes')return !!g.notes[k];
   if(kind==='caution')return !!q.note;
   if(kind==='extra')return !q.r&&!q.kind&&!q.fromPYQ;
   if(kind==='clarified')return !!q.fromPYQ;
   if(kind==='added')return !!q.added;
   if(kind==='pair'||kind==='recall')return q.kind===kind;
   if(kind==='dated')return !!q.dated;
   if(kind==='solid')return x&&x.streak>=2&&!q.note&&x.due>now;
   if(kind==='pyq')return !!q.r;
   if(kind==='correct')return !q.note&&x&&x.last===q.key;
   if(kind==='wrong')return !q.note&&x&&x.last>=0&&x.last!==q.key;
   if(kind==='skipped')return !q.note&&x&&x.last===-1;
   if(kind==='due')return !q.note&&x&&x.due<=now;
   return true
  })
 }
 function shuffle(list,rng){
  const out=list.slice();
  for(let i=out.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[out[i],out[j]]=[out[j],out[i]]}
  return out
 }
 function priority(g,list,now){
  const rank=k=>!g.log[k]?1:g.log[k].due<=now?0:2;
  return list.slice().sort((a,b)=>rank(a)-rank(b)||(g.log[a]||{}).at-(g.log[b]||{}).at)
 }
 function daily(g,now=Date.now()){
  const due=subset(g,'due',all,now).sort((a,b)=>g.log[a].due-g.log[b].due);
  const fresh=subset(g,'unread',ids.filter(k=>!cards[k].note));
  const newCards=guide.length?drills(g):[];
  const list=new Set([...due.slice(0,5),...fresh.slice(0,2),...newCards.slice(0,3),...fresh,...newCards,...due,...priority(g,all.filter(k=>!cards[k].note),now)]);
  return Array.from(list).slice(0,10)
 }
 function start(g,now=Date.now(),rng=Math.random,mode='pyq'){
  if(g.run)return g.run;
  // Use the rounded nine-shift mean. Favour least-tested items within each subject.
  const hits=Object.create(null);
  for(const t of g.tests)for(const k of t.keys)hits[k]=(hits[k]||0)+1;
  const usedSets=new Set();
  const selected=groups.flatMap((group,j)=>{
   if(mode==='guide'){
    const eligible=shuffle(expanded.filter(k=>cards[k].topic===j),rng);
    const sortKey=k=>(hits[k]||0)*100+(g.log[k]?1:0);
    eligible.sort((a,b)=>sortKey(a)-sortKey(b));
    const keys=[];
    const count=Math.round(group.ids.length/shifts.length);
    for(let i=0;i<count;i++){
     const kind=i===count-1?'pair':'recall';
     const k=eligible.find(k=>cards[k].kind===kind&&!usedSets.has(k.split('-').slice(0,2).join('-')));
     if(!k)throw Error('Incomplete question pool');
     keys.push(k);usedSets.add(k.split('-').slice(0,2).join('-'))
    }
    return keys
   }
   const pool=shuffle(group.ids.filter(k=>!cards[k].note),rng);
   pool.sort((a,b)=>(hits[a]||0)-(hits[b]||0));
   return pool.slice(0,Math.round(group.ids.length/shifts.length))
  });
  if(selected.length!==20)throw Error('Unexpected GK distribution');
  return g.run={...(mode==='guide'?{mode}:{}),at:now,keys:shuffle(selected,rng),picks:Array(20).fill(-1),ms:Array(20).fill(0),pos:0}
 }
 function result(t){
  const right=t.keys.filter((k,i)=>cards[k].key===t.picks[i]).length;
  const skipped=t.picks.filter(v=>v===-1).length,wrong=t.keys.length-right-skipped;
  return {right,wrong,skipped,net:right-wrong/4,ms:t.ms.reduce((a,b)=>a+b,0)}
 }
 function finish(g,now=Date.now()){
  const t=g.run;if(!t)return;
  t.keys.forEach((k,i)=>record(g,k,t.picks[i],t.ms[i],now));
  t.end=now;g.tests.unshift(t);g.run=null;return result(t)
 }
 return {clarified,guide,recall,pairs,expanded,sets,route,batch,units,all,ids,extra,groups,cards,shifts,clean,validate,erase,record,subset,daily,start,result,finish}
}
if(typeof module!=='undefined')module.exports=createGK;
