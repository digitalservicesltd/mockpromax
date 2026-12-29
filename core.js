'use strict';
// A record holds references to fixed items. The private question bank stays outside backups.
function createEngine(db) {
 const names=db.subjects, parts=['A','B','Full'], modes=['Part A','Part B','Full paper'];
 const keys=Object.create(null), byQ=Object.create(null);
 const all=Array.from({length:11},(_,i)=>i), range=i=>i===0?all.slice(0,5):i===1?all.slice(5):all;
 const items=(test,j,arr)=>arr.map((q,k)=>{
  const ref=test+'-'+j+'-'+k;
  keys[ref]={...q,j,ref};
  if(!byQ[q.id])byQ[q.id]=ref;
  return ref;
 });
 const bank=db.tests.map((paper,n)=>paper.map((arr,j)=>items(n,j,arr)));
 const pilots=db.pilots.map((arr,i)=>items('p',i*2,arr));
 const catalog={};
 function register(id,label,number,level,groups){
  const refs=groups.flat(), sections=[];
  refs.forEach((ref,i)=>{
   const j=keys[ref].j;
   if(!sections.length||sections[sections.length-1].j!==j)sections.push({j,start:i,end:i});
   sections[sections.length-1].end++;
  });
  return catalog[id]={id,label,number,level,refs,sections};
 }
 for(let i=0;i<15;i++){
  for(let p=0;p<3;p++)register(parts[p]+i,modes[p],i%5+1,Math.floor(i/5),range(p).map(j=>bank[i+(p===2?15:0)][j]));
  all.forEach(j=>register('S'+j+'_'+i,names[j],i%5+1,Math.floor(i/5),[bank[30+i][j]]));
 }
 pilots.forEach((group,i)=>register('P'+i,names[i*2]+' PYQ',1,3,[group]));
 function get(id){
  if(catalog[id])return catalog[id];
  const [base,j]=id.split('.');
  const p=catalog[base];
  if(!p||!p.sections.some(x=>x.j===+j))throw Error('Unknown paper');
  return register(id,names[j]+' · '+p.label,p.number,p.level,[p.refs.filter(r=>keys[r].j===+j)]);
 }
 function custom(j,refs){
  if(!refs.length||refs.some(x=>!keys[x]||keys[x].j!==j))throw Error('Invalid revision set');
  return register('W'+j,'Review · '+names[j],1,4,[refs]);
 }
 function begin(p,minutes,locked,trial,now){
  if(!Number.isInteger(minutes)||minutes<1||minutes>240)throw Error('Use 1–240 whole minutes.');
  return {paper:p.id,uid:now.toString(36),refs:[...p.refs],start:now,deadline:now+minutes*60000,at:now,pos:0,cur:0,locked:!!locked&&p.sections.length>1,trial,rows:p.refs.map((_,i)=>({a:-1,v:i?0:1,m:0,f:false,c:[]}))};
 }
 function charge(r,now){const t=Math.max(r.at,Math.min(r.deadline,now));r.rows[r.pos].m+=t-r.at;r.at=t}
 function section(r){
  if(r.paper[0]==='W')return [{j:keys[r.refs[0]].j,start:0,end:r.refs.length}];
  return get(r.paper).sections;
 }
 function go(r,i,now,confirm=false){
  if(!Number.isInteger(i)||i<0||i>=r.rows.length||now>=r.deadline)return false;
  const to=section(r).findIndex(s=>i>=s.start&&i<s.end);
  if(r.locked&&to!==r.cur&&(!confirm||to!==r.cur+1))return false;
  charge(r,now);
  if(r.pos!==i){r.cur=to;r.pos=i;r.rows[i].v++}
  return true;
 }
 function answer(r,a,now){
  if(now>=r.deadline||!Number.isInteger(a)||a< -1||a>3)return false;
  charge(r,now);const x=r.rows[r.pos];
  if(x.a!==a){x.a=a;x.c.push([a,now-r.start])}
  return true
 }
 function detail(r){
  return r.refs.map((ref,i)=>{
   const q=keys[ref],x=r.rows[i],a=x.a,score=a===-1?0:a===q.k?1:-.25;
   const first=(x.c||[]).find(v=>v[0]>=0);
   return {...x,q,i,ref,score,slow:x.m!=null&&x.m>q.m*1000,lost:first&&first[0]===q.k&&score<0,won:first&&first[0]!==q.k&&score===1};
  })
 }
 function stats(xs){
  const right=xs.filter(x=>x.score===1).length,wrong=xs.filter(x=>x.score<0).length;
  return {right,wrong,skip:xs.length-right-wrong,net:right-wrong/4,acc:right+wrong?Math.round(right*100/(right+wrong)):null,
    time:xs.some(x=>x.m==null)?null:xs.reduce((t,x)=>t+x.m,0)};
 }
 function clean(){return {version:db.version,active:{},history:[],seen:{},pins:{},dark:false,examDark:false}}
 function erase(state,id,fields){
  const hit=x=>id==='*'||id===x;
  if(fields.includes('active'))for(const k in state.active)if(hit(k))delete state.active[k];
  if(fields.includes('history'))state.history=state.history.filter(r=>!hit(r.paper));
  for(const r of state.history.filter(r=>hit(r.paper))){
   if(fields.includes('time')){for(const x of r.rows){x.m=null;for(const a of x.c)a[1]=null}delete r.at;delete r.start;delete r.deadline}
   if(fields.includes('changes'))for(const x of r.rows){x.c=[];x.f=false;x.v=0}
   if(fields.includes('weak'))r.hideWeak=true;
  }
  for(const name of ['seen','pins'])if(fields.includes(name))for(const k in state[name])if(hit(k))delete state[name][k];
  if(id==='*'&&fields.includes('theme'))state.dark=state.examDark=false;
 }
 function validate(x){
  const fail=()=>{throw Error('Invalid or incompatible backup')};
  if(!x||x.version!==db.version||!Array.isArray(x.history))fail();
  const validId=id=>typeof id==='string'&&(/^(?:A|B|Full)\d{1,2}(?:\.\d{1,2})?$|^S\d{1,2}_\d{1,2}$|^P[01]$|^W(?:10|[0-9])$/.test(id))&&(id[0]==='W'||!!get(id));
  for(const field of ['active','seen','pins']){
   if(!x[field]||typeof x[field]!=='object'||Array.isArray(x[field]))fail();
   for(const [id,v] of Object.entries(x[field])){
    if(!validId(id))fail();
    if(field==='active'){if(v.paper!==id||v.trial||v.end)fail()}
    else if(!Array.isArray(v)||v.some(k=>typeof k!=='string'||!keys[k]))fail()
   }
  }
  const safe=t=>Number.isSafeInteger(t)&&t>=0;
  for(const r of Object.values(x.active).concat(x.history)){
   if(!validId(r.paper)||!Array.isArray(r.rows)||!r.rows.length||r.rows.length>200||!Array.isArray(r.refs)||r.refs.length!==r.rows.length||r.refs.some(ref=>typeof ref!=='string'||!keys[ref]))fail();
   if(r.paper[0]!=='W'?get(r.paper).refs.join()!==r.refs.join():r.refs.some(ref=>keys[ref].j!==Number(r.paper.slice(1))))fail();
   if(!safe(r.pos)||r.pos>=r.rows.length||!safe(r.cur)||!section(r)[r.cur]||r.pos<section(r)[r.cur].start||r.pos>=section(r)[r.cur].end)fail();
   if(!r.end&&(!safe(r.at)||!safe(r.deadline)||!safe(r.start)||r.start>r.at||r.at>r.deadline))fail();
   if(r.end&&!safe(r.end))fail();
   for(const v of r.rows){
    if(![-1,0,1,2,3].includes(v.a)||!safe(v.v)||(!safe(v.m)&&!(r.end&&v.m===null))||!Array.isArray(v.c)||v.c.some(a=>!Array.isArray(a)||![-1,0,1,2,3].includes(a[0])||!(safe(a[1])||a[1]===null)))fail()
   }
  }
  if(x.history.some(r=>!r.end))fail();
  return x
 }
 return {keys,names,byQ,get,custom,catalog,begin,go,answer,section,charge,detail,stats,clean,erase,validate}
}
if(typeof module!=='undefined')module.exports=createEngine;
