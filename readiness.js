'use strict';
// Use one eligible run per paper. Retakes, partial extracts and untimed
// records must not inflate the comparison window.
function readinessSample(runs){
 const first=new Map();
 for(const r of runs){
  if(r.trial||!r.locked||!r.end||!/^Full\d+$/.test(r.paper)||r.rows.length!==200||
    !Number.isFinite(r.start)||r.deadline-r.start!==7200000||!r.rows.some(x=>x.a>=0))continue;
  if(!first.has(r.paper)||r.end<first.get(r.paper).end)first.set(r.paper,r)
 }
 const records=[...first.values()].sort((a,b)=>b.end-a.end).slice(0,5);
 const scores=records.map(r=>{
  const rows=engine.detail(r),net=predicate=>engine.stats(rows.filter(x=>predicate(x.q.j))).net;
  return {r,rows,full:net(()=>true),a:net(j=>j<5),b:net(j=>j>=5),math:net(j=>j>=5&&j<10),teach:net(j=>j===10)}
 });
 return scores
}
function readinessStats(scores){
 const middle=k=>median(scores.map(x=>x[k]));
 const rows=scores.filter(x=>!x.r.hideWeak).flatMap(x=>x.rows);
 const topics=new Map();
 for(const x of rows){
  const key=x.q.j+'|'+x.q.t;
  if(!topics.has(key))topics.set(key,[]);
  topics.get(key).push(x)
 }
 const weak=[...topics.values()].filter(a=>a.length>=5).map(a=>{
  const stats=engine.stats(a),loss=stats.wrong*1.25+stats.skip;
  return {j:a[0].q.j,topic:a[0].q.t,stats,count:a.length,loss}
 }).filter(a=>a.loss>0).sort((a,b)=>b.loss-a.loss||b.stats.wrong-a.stats.wrong);
 const timed=rows.filter(x=>x.a>=0&&x.away===0&&x.m!=null&&x.m>0);
 const bands=[['Within target',timed.filter(x=>!x.slow)],
  ['Over target',timed.filter(x=>x.slow)],
  ['Labelled as guesses',rows.filter(x=>x.a>=0&&x.reason===4)]].map(([label,a])=>{
   const s=engine.stats(a);
   return {label,n:a.length,...s,skipDelta:-s.net}
  }).filter(b=>b.n);
 return {full:middle('full'),a:middle('a'),b:middle('b'),math:middle('math'),teach:middle('teach'),weak,bands}
}
let readyActions=[];
function readyTopic(i){
 const entry=readyActions[i];
 if(!entry)return;
 const {j,topic}=entry,slot='W'+j;
 if(state.active[slot])return openModal('Practice in progress','<p>Finish your current practice in '+esc(N[j])+' first.</p>'+btn('Resume',"resume('"+slot+"')",'blue'));
 const pool=engine.fresh(j,entry.level,Object.values(state.seen).flat(),topic);
 if(!pool.length)return toast('No unseen questions remain for this topic at this level.');
 const p=engine.custom(j,pool);
 p.freshLevel=entry.level;p.topicDrill=true;p.label=N[j]+' · '+topic+' · '+levels[entry.level];
 setup(slot)
}
function readinessPanel(runs){
 readyActions=[];
 if(!(db.release>=5)||modeFilter!=='*'||!['all','full'].includes(compareMode))return '';
 const sample=readinessSample(runs),n=sample.length;
 const rule='Uses the first saved attempt with at least one answer for each distinct locked, 120-minute full paper in this filter. Only the latest five qualifying papers with timing records count.';
 if(n<3)return `<section class="panel readyIntro"><div><h2>Exam readiness</h2><p>${n} of 3 different full papers recorded. Complete ${3-n} more to see your recent score range.</p><details><summary>What counts?</summary><p>${rule}</p></details></div>${btn('Full papers '+ic('arrow'),"mockType=2;level=compareLevel==='all'?0:+compareLevel;nav('library')",'solid')}</section>`;
 const s=readinessStats(sample);
 const goal=state.targets&&sum(state.targets,t=>t);
 const totals=sample.map(x=>x.full),min=Math.min(...totals),max=Math.max(...totals);
 const vs=goal==null?'':`<span class="readyGap">${signed(s.full-goal)} vs goal · ${totals.filter(v=>v>=goal).length}/${n} reached it</span>`;
 const sub=(label,net,max)=>`<div><small>${label}</small><b>${net}<small> / ${max}</small></b><meter min="0" max="${max}" value="${Math.max(0,net)}" aria-label="${label} points out of ${max}"></meter></div>`;
 const seen=Object.values(state.seen).flat(),options=compareLevel==='all'?[0,1,2]:[+compareLevel];
 const topics=s.weak.slice(0,3).map(x=>{
  const level=options.find(l=>engine.fresh(x.j,l,seen,x.topic).length);
  const i=readyActions.push({...x,level})-1;
  return [esc(N[x.j])+' · '+esc(x.topic),x.stats.wrong,x.stats.skip,x.loss,level==null?'No unseen set':btn('Practise · '+levels[level],'readyTopic('+i+')','topicLink')]
 });
 const action=topics.length?`<h3>Topics costing the most marks</h3>${table(['Topic','Wrong','Skipped','Gap to full marks','Unseen set'],topics)}<small>Topics with at least five questions. Each wrong answer costs 1.25 against a correct answer. Each skip costs 1 mark. Practice uses the lowest available level in this filter.</small>`:'';
 return `<section class="panel readiness"><div class="row between"><h2>Exam readiness</h2>${targetLabel()}</div>
 <div class="readyOverview"><div class="readyLead"><small>MEDIAN · ${n} FULL PAPERS</small><strong>${s.full}<small> / 200</small></strong><span>Observed range · ${min} to ${max}</span>${vs}</div>
 <div class="readyParts">${sub('Part A',s.a,100)}${sub('Part B',s.b,100)}${sub('Mathematics',s.math,90)}${sub('Teaching',s.teach,10)}</div></div>
 <details class="readyDetail"><summary>Score history and calculation</summary>${table(['Full paper','Net','Part A','Part B','Maths','Teaching'],sample.map(x=>[btn(name(paperFor(x.r)),'review(state.history['+state.history.indexOf(x.r)+'])','topicLink'),x.full,x.a,x.b,x.math,x.teach]))}<p>${rule} Each median is calculated separately. The range describes your practice results. It cannot predict the exam cutoff.</p></details>
 ${action}
 ${s.bands.length?`<details class="readyDetail"><summary>Attempt or skip · What would have changed?</summary><p>Skipping an entire group removes its gains and penalties. The last column shows the change across all ${n} papers, without assuming you could use the extra time to earn marks elsewhere.</p>${table(['Answer group','Attempts','Right','Wrong','Net','If all skipped'],s.bands.map(b=>[b.label,b.n,b.right,b.wrong,b.net,signed(b.skipDelta)]))}
 <small>Speed groups use each question’s time target and exclude missing or interrupted timing. Guess labels may overlap with them. Never add these rows together. Reset revision entries stay out of both topic and decision tables.</small></details>`:''}
 </section>`
}
