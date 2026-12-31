'use strict';
const GKDesk=(()=>{
 // Keep the lesson reader on the same view when a learner returns from practice.
 let chapter=-1,focusSet=0,areaGuide=-1,findGuide='',masked=false,scopeGuide='all';
 const guideOn=()=>gk&&gk.guide.length>0;
 function sprintKeys(i){
  const c=gk.guide[i];
  return gk.units[i].ids.filter(k=>!gk.cards[k].note).concat(c.sets.map((t,j)=>t.keys[(i+j)%t.rows.length]))
 }
 function sprint(i){
  const keys=sprintKeys(i),weak=keys.filter(k=>!subset('correct',[k]).length);
  start(weak.length?weak:keys,0,'Lesson checkpoint')
 }
 function setStage(n){
  findGuide='';areaGuide=-1;scopeGuide='s'+n;turn(-1)
 }
 function pathPanel(){
  const index=Number(scopeGuide[1]),active=scopeGuide[0]==='s';
  if(!active)return '';
  const list=db.gk.stages[index],order=gk.route.filter(i=>list.includes(i));
  const pool=order.flatMap(i=>gk.units[i].ids.filter(k=>!gk.cards[k].note));
  const counts=gk.shifts.map(s=>pool.filter(k=>gk.cards[k].r.shift===s).length);
  const done=order.filter(i=>subset('correct',sprintKeys(i)).length===sprintKeys(i).length);
  const next=order.find(i=>!done.includes(i)),k=next==null?order[0]:next;
  return `<div class="g9Path"><small>NET TARGET &nbsp; 10–13 / 20</small>
   <div class="g9Stages">${db.gk.stages.map((v,j)=>action('Stage '+(j+1)+' · '+v.length+' lessons','setStage('+j+')',j===index?'solid':'','aria-pressed="'+(j===index)+'"')).join('')}</div>
   <h2>${done.length} / ${list.length} checkpoints passed</h2>
   ${bar(done.length,list.length)}
   <p>${done.length===order.length?'Stage complete. Revise due cards or move on.':'Next · '+esc(gk.units[k].title)}. Each checkpoint uses the lesson’s eligible past questions and one recall per table. Get every latest answer right to clear it.</p>
   <div class="gkLine">${action('Study lesson','turn('+k+')')+action('Take checkpoint','sprint('+k+')','solid')}</div>
   <details><summary>${Math.min(...counts)}–${Math.max(...counts)} questions per past shift · see coverage</summary>
    <p>Each stage includes earlier lessons. We selected the fewest lessons covering at least ${[6,10,13][index]} eligible questions in each of the nine papers and all seven subjects, within the next stage. The count excludes 16 flagged questions. This measures past topic coverage, not your expected score. Checkpoint progress stays at stage level when filtering below.</p>
    <div class="g9Counts">${counts.map((n,i)=>'<div><b>'+n+'</b><small>'+esc(gk.shifts[i])+'</small></div>').join('')}</div>
   </details></div>`
 }


 const caption=k=>k.fromPYQ?'Rewritten practice':k.kind==='pair'?'Check two pairs':k.kind?'Recall':'Concept check';
 const typeOf=t=>t.mode==='guide'?'Handbook':'Past papers';
 const cover=ks=>known(ks)+' / '+ks.length;
 const mastery=ks=>subset('solid',ks).length;
 function guideStart(){
  return gk.route.find(i=>known(gk.guide[i].keys)<gk.guide[i].keys.length)
 }
 function guideTile(){
  const next=guideStart();
  return `<section class="g9Intro"><div><small>GK HANDBOOK &nbsp; · &nbsp; 35 LESSONS</small>
  <h2>${gk.sets.length} study tables &amp; ${gk.expanded.length.toLocaleString('en-IN')} practice questions</h2>
  <p>${next==null?'You’ve reviewed every handbook question. Try a fresh mixed test.':'Next by paper frequency · '+esc(gk.units[next].title)+' ('+gk.guide[next].shifts+' of 9 shifts)'}</p>
  </div><div class="gkLine">${action('10–13 plan','setStage(0)','solid')+action('Handbook','select(4)')+action('Current affairs','news()')+(gk.clarified.length?action('New tables · '+gk.sets.filter(t=>t.added).length,'news("added")')+action('Clarified questions · '+gk.clarified.length,'clarify()'):'')}</div></section>`
 }
 function news(scope='news'){scopeGuide=scope;areaGuide=-1;findGuide='';turn(-1)}
 function turn(i,s=0){
  leave();tab=4;chapter=i;focusSet=s;masked=false;
  if(i>=0&&s<0){
   const sets=gk.guide[i].sets;
   focusSet=Math.max(0,sets.findIndex(t=>known(t.keys)<t.keys.length))
  }
  show()
 }
 const newsSet=t=>t.keys.some(k=>gk.cards[k].dated);
 function collection(){
  const term=findGuide.trim().toLowerCase();
  return gk.route.map(i=>{
   const u=gk.units[i],c=gk.guide[i];
   if(areaGuide>=0&&areaGuide!==u.topic)return null;
   if(scopeGuide[0]==='s'&&!db.gk.stages[+scopeGuide[1]].includes(i))return null;
   const blocks=c.sets.filter(t=>(scopeGuide!=='added'||t.added)&&(scopeGuide!=='news'||newsSet(t))&&
    (!term||[u.title,gk.groups[u.topic].title,c.h,t.title,t.rule,t.label,...t.rows.flat()].join(' ').toLowerCase().includes(term)));
   const keys=blocks.flatMap(t=>t.keys);
   return keys.length?{i,u,c,blocks,keys}:null
  }).filter(Boolean)
 }
 function guideFilter(k,v){
  if(k==='topic')areaGuide=+v;
  if(k==='q')findGuide=v;
  if(k==='scope'){scopeGuide=v;show();return}
  $('#g9List').innerHTML=indexGuide()
 }
 function indexGuide(){
  const rows=collection(),count=rows.reduce((n,r)=>n+r.blocks.length,0);
  return `<div class="gkLine g9Summary"><b>${rows.length} lessons · ${count} tables</b>
  ${action('Practise '+Math.min(10,rows.reduce((n,r)=>n+r.keys.length,0)),'quickGuide()','solid',enabled(count))}</div>
  ${rows.length?rows.map(({c,u,i,blocks,keys})=>{
   const target=blocks.find(t=>known(t.keys)<t.keys.length)||blocks[0];
   return action(`<span class="g9Freq"><b>${c.shifts}<small>/9</small></b><small>shifts</small></span>
    <span><small>${title(u.topic)} · ${u.ids.length} PYQs</small><strong>${esc(u.title)}</strong>
    <span class="g9Topics">${blocks.map(t=>esc(t.label)).join(' · ')}</span></span>
    <span><small>${cover(keys)}</small>${bar(known(keys),keys.length)}</span>${ic('arrow')}`,
    'turn('+i+','+c.sets.indexOf(target)+')','g9Entry')
  }).join(''):'<p>No matches. Clear your search or choose all subjects.</p>'}`
 }
 function interleave(tables){
  const keys=[];
  for(let r=0;r<Math.max(0,...tables.map(t=>t.keys.length));r++){
   for(const t of tables)if(t.keys[r])keys.push(t.keys[r])
  }
  return keys
 }
 function quickGuide(){
  start(gk.batch(profile(),interleave(collection().flatMap(x=>x.blocks))),0,'Quick practice')
 }
 function handbook(){
  if(chapter>=0)return chapterView();
  return `<section class="panel g9Book"><div class="gkLine"><h2>${scopeGuide==='news'?'Current affairs & dated facts':scopeGuide==='added'?'New study tables':'GK handbook'}</h2>
  ${action('Clear filters','select(4)','quiet')}</div>
  <p>${scopeGuide==='news'?'These tables include events and figures from 2024–27, including announced plans. Each event belongs to its stated year. This is a selected offline collection, with updates through December 2026.':'Sorted by the number of past shifts that tested each lesson. The tables also teach related material beyond the paper. A shift count describes the whole lesson, not each new fact.'}</p>
  ${pathPanel()}<div class="g9Filters">
  <input type="search" aria-label="Find in handbook" value="${esc(findGuide)}" placeholder="Find a person, event, place or term" oninput="GKDesk.guideFilter('q',this.value)">
  <select aria-label="Handbook subject" onchange="GKDesk.guideFilter('topic',this.value)">
  <option value="-1">All subjects</option>${gk.groups.map((t,i)=>`<option value="${i}" ${i===areaGuide?'selected':''}>${title(i)}</option>`).join('')}</select>
  <select aria-label="Handbook coverage" onchange="GKDesk.guideFilter('scope',this.value)"><option value="all">All tables</option>${gk.clarified.length?'<option value="added" '+(scopeGuide==='added'?'selected':'')+'>New tables</option>':''}<option value="news" ${scopeGuide==='news'?'selected':''}>Current affairs &amp; dates</option>${db.gk.stages.map((v,i)=>'<option value="s'+i+'" '+(scopeGuide==='s'+i?'selected':'')+'>Stage '+(i+1)+' · '+v.length+' lessons</option>').join('')}</select>
  </div><div id="g9List">${indexGuide()}</div></section>`
 }
 function shownTables(c){
  if(scopeGuide!=='added')return c.sets;
  const group=collection().find(row=>row.c===c);
  return group&&group.blocks.includes(c.sets[focusSet])?group.blocks:c.sets
 }
 function quickSet(n){
  const c=gk.guide[chapter],t=c.sets[focusSet];
  const tables=shownTables(c);
  const list=n===0?t.keys:n===1?gk.batch(profile(),interleave(tables)):n===2?gk.units[chapter].ids:tables.map(t=>t.keys.at(-1));
  start(list,0,n===0?t.label:gk.units[chapter].title)
 }
 function flipCell(el){
  const open=el.getAttribute('aria-expanded')!=='true';
  el.setAttribute('aria-expanded',String(open));
  el.textContent=open?el.dataset.answer:'Reveal'
 }
 function hideTerms(){
  masked=!masked;$('#g9Body').innerHTML=studyTable()
 }
 function studyTable(){
  const c=gk.guide[chapter],t=c.sets[focusSet],rows=t.rows;
  return `<div class="gkLine"><h2>${esc(t.label)}</h2>
  ${action(masked?'Show all answers':'Hide answers','hideTerms()','','aria-pressed="'+masked+'"')}</div>
  ${masked?'<p>Read each clue first. Reveal one answer at a time. Self-checks leave your review schedule unchanged.</p>':'<p class="g9Rule">'+esc(t.rule)+'</p>'}
  <div class="g9Grid"><div><b>${esc(t.title)}</b><b>Key clue</b></div>${rows.map(([a,b])=>
   '<div>'+(masked?btn('Reveal','GKDesk.flipCell(this)','','aria-expanded="false" data-answer="'+esc(a)+'"'):'<strong>'+esc(a)+'</strong>')+'<span>'+esc(b)+'</span></div>').join('')}</div>
  ${!masked&&t.links?.length?referenceLinks(t.links):''}
  <div class="gkLine g9Bottom">${action('Practise table · '+t.keys.length,'quickSet(0)','solid')+
  action('Pairs only · '+shownTables(c).length,'quickSet(3)')+action('Lesson mix · '+Math.min(10,shownTables(c).flatMap(t=>t.keys).length),'quickSet(1)')}</div>`
 }
 const refsOf=c=>c.refs.length?`<details class="g9Refs"><summary>Lesson sources &amp; further reading · ${c.refs.length}</summary>
  <p>All study material works offline. Links open the external reference.</p>
  ${c.refs.map(([label,url])=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(label)+' ↗</a>').join('')}</details>`:'';
 function chapterView(){
  const i=chapter,c=gk.guide[i],u=gk.units[i];
  const rows=collection(),ix=rows.findIndex(x=>x.i===i);
  const tables=shownTables(c),at=tables.indexOf(c.sets[focusSet]),keys=tables.flatMap(t=>t.keys);
  const next=ix<0?null:rows[ix+1],last=at===tables.length-1;
  return `<section class="panel g9Page">
  <div class="gkLine">${action('‹ Handbook','turn(-1)','quiet')}<small>${title(u.topic)} · ${u.ids.length} PYQs in ${c.shifts} shifts</small></div>
  <h2>${esc(u.title)}</h2><p>${esc(u.text)}</p>
  <div class="gkCue" lang="hi">${esc(c.h)}</div>
  <div class="gkLine g9Bottom"><small>${cover(keys)} reviewed · ${mastery(keys)} retained</small>
  ${action('Original PYQs · '+u.ids.length,'quickSet(2)','quiet')+action('Checkpoint','sprint('+i+')')}</div>
  <div class="g9Chooser">${tables.map((t,j)=>action((j+1)+' · '+esc(t.label),'turn('+i+','+c.sets.indexOf(t)+')',j===at?'solid':'','aria-pressed="'+(j===at)+'"')).join('')}</div>
  <div id="g9Body">${studyTable()}</div>
  ${refsOf(c)}
  <div class="gkLine g9Bottom">${action('‹ Previous','turn('+i+','+c.sets.indexOf(tables[at-1])+')','',enabled(at))}
   <small>Table ${at+1} / ${tables.length}</small>
   ${last?(next==null?action('All lessons','turn(-1)'):action('Next lesson ›','turn('+next.i+','+next.c.sets.indexOf(next.blocks[0])+')')):action('Next table ›','turn('+i+','+c.sets.indexOf(tables[at+1])+')')}</div>
  </section>`
 }
 function compare(q){
  if(!q.kind)return '';
  return `<div class="g9Compare"><b>${q.kind==='pair'?'Correct matches':'Know the other choices'}</b>
    ${q.contrast.map(([a,b])=>'<div><strong>'+esc(a)+'</strong> · '+esc(b)+'</div>').join('')}</div>`
 }
 function revisionGuide(){
  const rows=gk.groups.map((t,i)=>{
   const ks=gk.expanded.filter(k=>gk.cards[k].topic===i),ok=subset('correct',ks).length,bad=subset('wrong',ks).length;
   const due=subset('due',ks).length;
   return [action(title(i),'bySubject('+i+')','quiet'),cover(ks),ok+bad?part(ok,ok+bad)+'%':'—',mastery(ks),action('Revise '+Math.min(10,due),'focusDue('+i+')','',enabled(due))]
  });
  const pending=subset('due',gk.expanded).length;
  return `<section class="panel"><div class="gkLine"><h2>Handbook recall</h2>
   ${action('Revise next 10','focusDue(-1)','solid',enabled(pending))}</div>
   <p>${pending} due now. Retained means two or more correct answers on scheduled reviews with the next review still ahead. Accuracy uses the last attempted choice per question and excludes skips.</p>
   ${table(['Topic','Reviewed','Accuracy','Retained','Due now'],rows)}</section>`
 }
 function bySubject(i){areaGuide=i;scopeGuide='all';findGuide='';turn(-1)}
 function focusDue(i){
  const ks=queueKeys(0).filter(k=>gk.cards[k].kind&&(i<0||gk.cards[k].topic===i)).slice(0,10);
  start(ks,0,'Handbook review')
 }
 function recap(t){
  const keys=gk.units.map((u,i)=>{
   const ix=t.keys.map((k,j)=>gk.cards[k].unit===i?j:-1).filter(j=>j>=0);
   const errors=ix.filter(j=>gk.cards[t.keys[j]].key!==t.picks[j]);
   return {i,errors,ix,ms:ix.reduce((v,j)=>v+t.ms[j],0)}
  }).filter(o=>o.errors.length).sort((a,b)=>b.errors.length-a.errors.length||b.ms-a.ms);
  if(!keys.length)return '';
  return `<div class="g9Recap"><strong>Revise these lessons first</strong><small>Ranked by missed questions, then by time spent in this test.</small>
   ${keys.slice(0,3).map(({i,errors})=>action(esc(gk.units[i].title)+' · '+errors.length+' missed','turn('+i+','+(gk.cards[t.keys[errors[0]]].set||0)+')')).join('')}</div>`
 }


 const names=['Study plan','Question bank','Revision','20Q tests','Handbook'];
 let tab=0,topic=-1,deck=null,watch=0,timer=null,filter='pyq',area=-1,shift='',query='',page=0;
 const profile=()=>state.gk,known=keys=>keys.filter(k=>profile().log[k]).length;
 const subset=(key,keys)=>gk.subset(profile(),key,keys);
 const part=(n,d)=>d?Math.round(100*n/d):0;
 const action=(title,fn,style='',attrs='')=>btn(title,'GKDesk.'+fn,style,attrs);
 const fmt=ms=>(ms/1000).toFixed(1)+'s';
 const day=ms=>new Date(ms).toLocaleDateString('en-IN',{day:'numeric',month:'short'});
 const wrap=s=>setPage('<div class="gkDesk">'+s+'</div>');
 const bar=(n,d)=>`<div class="gkTrack"><i style="width:${part(n,d)}%"></i></div>`;
 const pinIcon=on=>`<svg class="ico" width="17" height="17" viewBox="0 0 24 24" fill="${on?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8"><path d="M6 3h12v18l-6-4-6 4Z"/></svg>`;
 const enabled=yes=>yes?'':'disabled';
 const title=i=>esc(gk.groups[i].title);
 const total=t=>t.ms.reduce((a,b)=>a+b,0);
 const testScore=t=>gk.result(t).net;
 const markText=q=>'ABCD'[q.key]+' · '+esc(q.o[q.key]);
 function referenceLinks(links){
  return '<div class="gkLinks"><small>Further reading</small>'+links.map((url,i)=>'<a href="'+esc(url)+'" target="_blank" rel="noreferrer noopener">'+(links.length>1?(i+1)+' · ':'')+esc(new URL(url).hostname.replace(/^www\./,''))+' ↗</a>').join('')+'</div>'
 }
 function clarify(id){
  const keys=id?['R'+id]:gk.clarified;
  start(keys,Math.max(0,keys.findIndex(k=>!profile().log[k])),'Clarified practice')
 }
 function explain(id,withAnswer=true){
  const q=gk.cards[id],links=q.links||[];
  return `<div class="gkExplain" lang="en">
  ${q.note?'<div class="gkCaution"><b>Source check · excluded from GK scoring</b>'+esc(q.note)+'</div>':''}
  ${withAnswer?'<small>'+(q.note?'Marked in the supplied PDF':q.r?'PYQ answer · PDF key':'Practice answer')+'</small><strong>'+markText(q)+'</strong>':''}
  <p>${esc(q.why)}</p>${compare(q)}
  ${q.fromPYQ?'<p>Practice version of '+esc(gk.cards[q.fromPYQ].r.shift)+' · Q'+gk.cards[q.fromPYQ].r.num+'. The original remains unscored.</p>':''}
  ${q.note&&gk.cards['R'+id]&&deck?.mode==='study'&&deck.keys[deck.pos]===id?action('Try the clarified question','clarify("'+id+'")','solid'):''}
  ${q.cue?'<div class="gkCue" lang="hi"><b>याद रखो</b> '+esc(q.cue)+'</div>':''}
  ${links.length?referenceLinks(links):''}
  </div>`
 }
 function leave(){
  stop();deck=null
 }
 function home(){
  areaGuide=-1;findGuide='';scopeGuide='all';
  tab=0;topic=-1;show()
 }
 function select(i){
  leave();tab=i;topic=-1;
  if(i===4||i===0||i===3){chapter=-1;areaGuide=-1;findGuide='';scopeGuide='all'}
  if(i===1){filter='pyq';area=-1;query='';shift='';page=0}
  show()
 }
 function show(){
  const head=`<div class="gkTabs${guideOn()?' extended':''}" role="group" aria-label="GK sections">${(guideOn()?[0,4,1,2,3]:[0,1,2,3]).map(i=>action(names[i],'select('+i+')',tab===i?'active':'','aria-pressed="'+(tab===i)+'"')).join('')}</div>`;
  wrap(head+[plan,bank,revision,tests,handbook][tab]());
  if(tab===1)list(page);
  window.scrollTo(0,0)
 }
 function plan(){
  if(topic>=0)return lessons();
  const g=profile(),read=known(gk.ids),due=subset('due').length;
  const next=gk.groups.findIndex(t=>known(t.ids)<t.ids.length);
  const i=next<0?0:next;
  const core=gk.groups.slice(0,3).flatMap(t=>t.ids),plus=gk.groups.slice(0,5).flatMap(t=>t.ids);
  return `<section class="gkHero">
   <div><span class="gkKicker">DSSSB &nbsp; / &nbsp; GENERAL AWARENESS</span>
   <h2>${read===180?'Revisit your weak areas':(read?'Continue with ':'Start with ')+title(i)}</h2>
   <p>${read===180?'Review due questions or try a mixed test to measure your net score.':esc(gk.groups[i].brief)}</p>
   <div class="gkLine">${action(read===180?'Open revision':read?'Continue study':'Open first lesson',read===180?'select(2)':'subject('+i+')','lime')+action('Practice 10','daily()','ghost')}</div></div>
   <div class="gkMeter"><svg width="128" height="128" viewBox="0 0 128 128" aria-hidden="true"><circle cx="64" cy="64" r="55" stroke="#426260"/><circle cx="64" cy="64" r="55" stroke="#c2f98a" stroke-dasharray="${345.575*read/180} 346" transform="rotate(-90 64 64)"/></svg>
   <div><b>${read}<small> / 180</small></b><span>PYQs reviewed</span></div></div></section>
   ${guideOn()?guideTile():''}<div class="gkLayout"><section class="panel gkPlan">
   <div class="gkLine"><h2>Topic priority</h2><small>9 past papers</small></div>
   <div class="gkRank gkLabels"><span>Study order</span><span>PYQs</span><span>Per paper</span><span>Reviewed</span><span></span></div>
   ${gk.groups.map((t,j)=>`<button class="gkRank" onclick="GKDesk.subject(${j})"><span><i>${pad(j+1)}</i>${title(j)}</span>
   <b>${t.ids.length}</b><span>${(t.ids.length/9).toFixed(1)} <small>${Math.min(...t.counts)}–${Math.max(...t.counts)}</small></span>
   <span>${known(t.ids)} / ${t.ids.length}${bar(known(t.ids),t.ids.length)}</span>${ic('arrow')}</button>`).join('')}
   <details><summary>Why this order?</summary><p>Polity and culture give repeatable rules. Events and sports had the highest count. The first three areas covered ${core.length} of 180 questions, averaging ${(core.length/9).toFixed(1)} per paper. With geography and science that rises to ${plus.length} questions, or ${(plus.length/9).toFixed(1)} per paper. Science appeared twice in every shift. Keep history and economics for wider coverage.</p><p>These are observed counts, not a prediction. The order favours reusable concepts and your 10–13 target.</p></details></section>
   <div><section class="panel gkTarget"><small>NET SCORE GOAL</small><h2>10–13 <span>/ 20</span></h2>
   <div class="gkScale"><i></i></div>
   <p>12 right, 4 wrong and 4 skipped give <b>11 net</b>. Each error costs 0.25.</p>
   ${g.tests.length?'<p>Last test <b>'+testScore(g.tests[0])+' / 20</b></p>':''}
   ${action(g.run?'Resume GK test':'Try a 20Q test','test()','solid wide')}</section>
   <section class="panel gkQuick"><h2>Study queues</h2>
   ${[['Due for review',due,'queue(0)'],['Saved questions',subset('saved').length,'queue(3)'],['Concept checks',gk.extra.length,'browse("extra")'],['Source cautions',subset('caution').length,'browse("caution")']].map(([n,x,fn])=>action('<span>'+n+'</span><b>'+x+' ›</b>',fn,'',enabled(x))).join('')}
   <small>These are 2025 papers. Events and statistics refer to their stated dates. PDF marks may differ from the final key.</small></section></div></div>`
 }
 function subject(i){topic=i;tab=0;show()}
 function lessons(){
  const t=gk.groups[topic],lessonIds=gk.units.map((u,n)=>n).filter(n=>gk.units[n].topic===topic);
  const first=lessonIds.find(n=>known(gk.units[n].ids)<gk.units[n].ids.length);
  return `<section class="panel gkLessonTop">
  ${action('‹ All topics','subject(-1)','quiet')}<h2>${title(topic)}</h2><p>${esc(t.brief)}</p>
  <div class="gkLine"><b>${known(t.ids)} / ${t.ids.length} PYQs reviewed</b>
  ${action('All topic questions','browse("pyq",'+topic+')')}</div>
  <div class="gkShifts">${t.counts.map((n,i)=>action('<b>'+n+'</b><small>'+esc(gk.shifts[i])+'</small>','browse("pyq",'+topic+','+i+')','','aria-label="'+esc(gk.shifts[i])+' · '+n+' questions"')).join('')}</div></section>
  ${lessonIds.map((n,i)=>{
   const u=gk.units[n],read=known(u.ids);
   return `<details class="panel gkLesson" ${n===(first===undefined?lessonIds[0]:first)?'open':''}><summary>
   <span>${pad(i+1)} &nbsp; ${esc(u.title)}</span><small>${read} / ${u.ids.length} PYQs</small></summary>
   <p>${esc(u.text)}</p><div class="gkLine">
   ${action('Study '+u.ids.length+' PYQs','lesson('+n+')','solid')+action((profile().log[u.bonus]?'Retry the new question':'Try a new question'),'lesson('+n+',true)')+(guideOn()?action('Study tables','turn('+n+',-1)'):'')}
   </div></details>`
  }).join('')}`
 }
 const filters={pyq:'180 PYQs',extra:'35 concept checks',all:'All questions',unread:'Unseen',due:'Due',wrong:'Incorrect',skipped:'Skipped',saved:'Saved',notes:'My notes',caution:'Source cautions',correct:'Last correct'};
 function browse(mode='pyq',i=-1,s=-1){
  leave();tab=1;filter=mode;area=i;shift=gk.shifts[s]||'';query='';page=0;show()
 }
 const dropdown=(label,change,options,value)=>'<select aria-label="'+label+'" onchange="GKDesk.filterBy(\''+change+'\',this.value)">'+Object.entries(options).map(([k,v])=>'<option value="'+esc(k)+'" '+(String(value)===k?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select>';
 function bank(){
  return `<section class="panel gkBank">
   <div class="gkLine"><h2>Study questions</h2>${action('Reset filters','browse()','quiet')}</div>
   <div class="gkFilters"><input type="search" aria-label="Search GK" placeholder="Search questions, concepts or ID" value="${esc(query)}" oninput="GKDesk.filterBy('q',this.value)">
   ${dropdown('Questions','mode',guideOn()?{...filters,...(gk.clarified.length?{clarified:'Clarified practice',added:'New handbook questions'}:{}),recall:'Handbook recall',pair:'Match pairs',dated:'Current & dated',solid:'Retained'}:filters,filter)}
   ${dropdown('Topic','topic',Object.fromEntries([['*','All topics'],...gk.groups.map((t,i)=>['g'+i,t.title])]),area<0?'*':'g'+area)}
   ${dropdown('Shift','shift',Object.fromEntries([['','All shifts'],...gk.shifts.map(s=>[s,s])]),shift)}</div>
   <div id="gkList"></div></section>`
 }
 function filterBy(k,v){
  if(k==='q')query=v;
  if(k==='mode'){filter=v;if(['extra','recall','pair','dated','added','clarified'].includes(v)){shift='';$('#page select[aria-label=Shift]').value=''}}
  if(k==='topic')area=v==='*'?-1:+v.slice(1);
  if(k==='shift'){shift=v;if(shift&&['extra','recall','pair','dated','added','clarified'].includes(filter)){filter='pyq';$('#page select[aria-label=Questions]').value=filter}}
  list(0)
 }
 function matches(){
  const q=query.trim().toLowerCase();
  return subset(filter).filter(k=>{
   const c=gk.cards[k];
   return (area===-1||area===c.topic)&&(!shift||c.r&&c.r.shift===shift)&&
    (!q||[k,c.label,c.s,...c.o,c.why,c.cue,profile().notes[k],gk.units[c.unit].title,gk.groups[c.topic].title].join(' ').replace(/\s+/g,' ').toLowerCase().includes(q))
  })
 }
 function list(n,move=false){
  const keys=matches(),size=12;
  page=Math.min(Math.max(0,n),Math.max(0,Math.ceil(keys.length/size)-1));
  const from=page*size,end=Math.min(keys.length,from+size);
  const pageBtns=()=>keys.length<=size?'':`<div class="gkLine">${action('‹','list('+(page-1)+',true)','','aria-label="Previous page" '+enabled(page))}
  <small>${from+1}–${end} / ${keys.length}</small>${action('›','list('+(page+1)+',true)','','aria-label="Next page" '+enabled(end<keys.length))}</div>`;
  $('#gkList').innerHTML=`<div class="gkLine gkListActions"><b>${keys.length} results</b>${pageBtns()}${action('Study results','read(0)','solid',enabled(keys.length))}</div>`+
  (keys.length?keys.slice(from,end).map((k,i)=>{
   const c=gk.cards[k],x=profile().log[k];
   const status=c.note?'Source check':!x?'Unseen':x.last===c.key?'Correct':x.last<0?'Skipped':'Retry';
   return action(`<span><small>${profile().stars[k]?'★ ':''}${title(c.topic)} · ${c.r?esc(c.r.shift)+' · Q'+c.r.num:esc(caption(c)+' · '+c.label)}</small>
   <span>${esc(c.s.replace(/\s+/g,' '))}</span></span><small class="${status==='Correct'?'good':''}">${status} ›</small>`,'read('+(from+i)+')','gkResult')
  }).join('')+pageBtns():'<p>No matches. Try a different topic or selection.</p>');
  if(move)$('#gkList').scrollIntoView({block:'start'})
 }
 const queues=['due','wrong','skipped','saved','notes','unread'];
 const queueTitles=['Due today','Wrong answers','Skipped or revealed','Saved questions','Your notes','Unseen PYQs'];
 function queueKeys(i){
  return subset(queues[i],i===5?gk.ids:gk.all).sort((a,b)=>((profile().log[a]||{}).due||0)-((profile().log[b]||{}).due||0))
 }
 function queue(i){start(queueKeys(i),0,queueTitles[i])}
 function revision(){
  const upcoming=gk.all.filter(k=>profile().log[k]&&profile().log[k].due>Date.now()).sort((a,b)=>profile().log[a].due-profile().log[b].due);
  return `<section class="panel"><div class="gkLine"><h2>Recall & revision</h2>${action('Practice 10','daily()','solid')}</div>
   <p>Correct answers return after 1, 3, 7 and then 14 days. Mistakes, skips and answers revealed without a choice are due immediately. Repeating an answer early does not extend the interval.</p>
   <div class="gkQueues">${queues.map((key,i)=>{
    const n=queueKeys(i).length;
    return action('<strong>'+n+'</strong><span>'+queueTitles[i]+' ›</span>','queue('+i+')','',enabled(n))
   }).join('')}</div>
   <p>${upcoming.length?upcoming.length+' scheduled for later. Next review on '+day(profile().log[upcoming[0]].due)+'.':'Answer questions in the study centre to build your schedule.'} Queues may overlap.</p></section>
   ${guideOn()?revisionGuide():''}${progress()}`
 }
 function progress(){
  return `<section class="panel"><h2>Topic accuracy</h2><p>Latest response per PYQ. New practice questions, skips and source cautions are excluded from accuracy.</p>${table(['Topic','Right','Wrong','Skipped','Accuracy'],gk.groups.map((t,i)=>{
   const n=subset('correct',t.ids).length,w=subset('wrong',t.ids).length;
   return [action(title(i),'browse("pyq",'+i+')','quiet'),n,w,subset('skipped',t.ids).length,n+w?part(n,n+w)+'%':'—']
  }))}</section>`
 }
 function tests(){
  const {run,tests}=profile();
  return `<section class="panel"><div class="gkLine"><h2>Mixed GK test</h2>${action(run?'Resume '+typeOf(run)+' test':'Start PYQ test','test()','solid')}</div>
  ${guideOn()?`<div class="g9Recap"><div class="gkLine"><b>Handbook test</b>${!run?action('Start handbook test','test(1)','solid'):run.mode==='guide'?'In progress':'Finish the active PYQ test first'}</div>
   <p>13 recall questions and 7 two-pair checks. Questions come from 20 different tables. Your score measures practice on related concepts. The PYQ test uses original past questions.</p></div>`:''}
  <p>20 questions · +1 correct · −0.25 wrong · 0 skipped. A stopwatch tracks visible study time. You can pause and return. Answers unlock on submission.</p>
  <p>Three questions from each topic and two from science, based on rounded nine-shift averages. Less-tested questions come first. The ${subset('caution').length} source cautions are excluded. GK tests are separate from mock scores.</p>
  ${run?'<b>In progress · '+run.picks.filter(v=>v>=0).length+' answered · '+clock(total(run))+'</b>':''}</section>
  <section class="panel"><h2>Test history</h2>${tests.length?table(['When','Net / 20','Right','Wrong','Skipped','Active time',''],tests.map((t,i)=>{
   const x=gk.result(t);
   return [date(t.end)+'<small>'+typeOf(t)+'</small>','<b class="'+(x.net>=10?'good':'')+'">'+x.net+'</b>',x.right,x.wrong,x.skipped,clock(x.ms),action('Review','report('+i+')')]
  })):'<p>After your first test, you’ll see your score, time and a breakdown of missed marks here.</p>'}</section>`
 }
 function report(i){
  leave();tab=3;
  const t=profile().tests[i],x=gk.result(t);
  wrap(`<section class="panel">${action('‹ All tests','select(3)','quiet')}<div class="gkLine"><h2>${x.net} / 20 · ${x.net>13?'Above target':x.net>=10?'Target reached':'Below target'}</h2><small>${date(t.end)}</small></div>
   <p>${x.right} right · ${x.wrong} wrong · ${x.skipped} skipped · ${typeOf(t)} · ${clock(x.ms)} active time. Wrong answers cost ${x.wrong/4} marks.</p>
   <div class="gkLine">${action('Review all','reviewTest('+i+')','solid')+action('Review missed','reviewTest('+i+',true)','',enabled(x.right<20))}</div>
   ${guideOn()?recap(t):''}${table(['Q','Topic','Your answer','Key','Time',''],t.keys.map((k,j)=>{
    const q=gk.cards[k];
    return [j+1,title(q.topic),'<b class="'+(t.picks[j]===q.key?'good':'red')+'">'+('ABCD'[t.picks[j]]||'Skipped')+'</b>','ABCD'[q.key],fmt(t.ms[j]),action('Why?','reviewTest('+i+',false,'+j+')')]
   }))}</section>`);window.scrollTo(0,0)
 }


 function start(keys,pos,label,review=null){
  if(!keys.length)return show();
  leave();deck={keys,pos,label,review,mode:review?'review':'study',answers:{},ms:{},done:{}};
  draw()
 }
 function daily(){start(gk.daily(profile()),0,'Practice 10')}
 function read(i){start(matches(),i,'Question bank')}
 function lesson(n,extra=false){
  const u=gk.units[n],keys=extra?[u.bonus]:u.ids;
  start(keys,Math.max(0,keys.findIndex(k=>!profile().log[k])),u.title)
 }
 function reviewTest(i,missed=false,pos=0){
  const t=profile().tests[i];
  start(t.keys.filter((k,j)=>!missed||t.picks[j]!==gk.cards[k].key),pos,missed?'Missed questions':'Test review',{i,t})
 }
 function test(guide=0){
  leave();
  const t=gk.start(profile(),Date.now(),Math.random,guide?'guide':'pyq');
  deck={keys:t.keys,pos:t.pos,label:typeOf(t)+' · 20Q',mode:'test'};
  save();draw()
 }
 const key=()=>deck.keys[deck.pos];
 function charge(){
  if(!watch||!deck)return;
  const now=Date.now(),ms=Math.max(0,now-watch);
  watch=now;
  if(deck.mode==='test')profile().run.ms[deck.pos]+=ms;
  if(deck.mode==='study')deck.ms[key()]=(deck.ms[key()]||0)+ms
 }
 function stop(){
  clearInterval(timer);timer=null;
  if(!watch)return;
  charge();watch=0;
  if(deck&&deck.mode==='test')save()
 }
 function resume(){
  if(!deck||watch||document.hidden||deck.mode==='review'||deck.mode==='study'&&deck.done[key()])return;
  watch=Date.now();
  if(deck.mode==='test'){
   let last=watch;
   timer=setInterval(()=>{
    charge();
    const out=$('#gkClock'),t=profile().run;
    if(out)out.textContent=clock(total(t));
    if(watch-last>=5000){save();last=watch}
   },500)
  }
 }
 if(typeof window!=='undefined'){
  document.addEventListener('visibilitychange',()=>document.hidden?stop():resume());
  window.addEventListener('pagehide',stop);window.addEventListener('pageshow',resume)
 }
 function jump(i){
  if(i<0||i>=deck.keys.length)return;
  stop();deck.pos=i;
  if(deck.mode==='test'){profile().run.pos=i;save()}
  draw()
 }
 function pick(i){
  if(deck.mode==='test'){profile().run.picks[deck.pos]=i;charge();save()}
  else if(deck.mode==='study'&&!deck.done[key()])deck.answers[key()]=i;
  else return;
  draw(false)
 }
 function check(){
  const k=key();
  if(deck.mode!=='study'||deck.done[k])return;
  stop();deck.done[k]=true;
  gk.record(profile(),k,deck.answers[k]==null?-1:deck.answers[k],deck.ms[k]||0);
  save();draw(false);
  $('#gkFeedback').scrollIntoView({block:'nearest'})
 }
 function retry(){
  const k=key();
  delete deck.done[k];delete deck.answers[k];delete deck.ms[k];
  draw()
 }
 function star(){
  const k=key(),pins=profile().stars;
  if(pins[k])delete pins[k];else pins[k]=true;
  save();draw(false)
 }
 function note(value){
  if(value.trim())profile().notes[key()]=value.slice(0,500);
  else delete profile().notes[key()];
  save()
 }
 function submit(){
  const count=profile().run.picks.filter(v=>v>=0).length;
  openModal('Submit GK test?',`<p>${count} answered · ${20-count} skipped. Your result will be saved in GK test history.</p><div class="gkLine">${btn('Keep working','closeModal()')+action('Submit test','finish()','solid')}</div>`)
 }
 function finish(){
  if(!deck||deck.mode!=='test'||!profile().run)return;
  stop();gk.finish(profile());deck=null;save();closeModal();report(0)
 }
 function back(){
  const {mode,review}=deck;leave();
  if(mode==='review')return report(review.i);
  if(mode==='test')tab=3;
  show()
 }
 function draw(move=true){
  const {mode,pos,keys,review}=deck,k=key(),q=gk.cards[k],g=profile(),u=gk.units[q.unit];
  const testing=mode==='test',study=mode==='study',t=testing?g.run:review&&review.t;
  const ix=t?t.keys.indexOf(k):pos,ans=t?t.picks[ix]:deck.answers[k];
  const open=!!review||study&&deck.done[k],chosen=ans!=null&&ans>=0;
  const source=q.r?`PYQ · ${esc(q.r.shift)} · Q${q.r.num} · PDF ${q.r.file}, p. ${q.r.page}`:caption(q)+(q.kind?' · '+esc(q.label):'');
  const palette=testing?`<section class="panel gkPalette"><div class="gkLine"><b>${t.picks.filter(v=>v>=0).length} / 20 answered</b><b id="gkClock">${clock(total(t))}</b></div>
   <div>${t.picks.map((v,i)=>action(i+1,'jump('+i+')',(v>=0?'marked ':'')+(i===pos?'current':''),'aria-label="Question '+(i+1)+(v>=0?', answered':', unanswered')+'"')).join('')}</div>
   ${action('Submit test','submit()','solid wide')}</section>`:'';
  const opts=q.o.map((o,i)=>{
   const correct=open&&!q.note&&q.key===i;
   const style=correct?'correct':ans!==i?'':open&&!q.note?'miss':'chosen';
   const suffix=correct?'Correct':open&&q.note&&q.key===i?'PDF key':'';
   return action(`<b>${'ABCD'[i]}</b><span>${mathText(joinPaperLines(o))}</span><small>${[ans===i?'Your pick':'',suffix].filter(Boolean).join(' · ')}</small>`,'pick('+i+')','gkOption '+style,'aria-pressed="'+(ans===i)+'" '+enabled(!open))
  }).join('');
  const due=study&&open&&g.log[k].due;
  const feedback=open?`<div id="gkFeedback">
   <div class="gkLine"><b>${q.note?'Unscored':!chosen?study?'Answer revealed':'Skipped':ans===q.key?'Correct':'Incorrect'} · ${fmt(t?t.ms[ix]:deck.ms[k]||0)}</b>
   ${due?'<small>'+(due<=Date.now()?'Due for review':'Next review · '+day(due))+'</small>':''}</div>
   ${explain(k)}</div>`:'';
  const last=pos===keys.length-1;
  const edit=testing?action('Clear answer','pick(-1)','quiet',enabled(chosen)):!open?action(chosen?'Check answer':'Show answer','check()','solid'):study?action('Try again','retry()','quiet'):'';
  const advance=study&&chosen&&!open?action('Clear pick','pick(-1)','quiet'):last?testing?action('Submit','submit()','solid'):action('Done','back()',open?'solid':''):action('Next ›','jump('+(pos+1)+')',open||testing?'solid':'');
  wrap(`<div class="gkLine gkTrail">${action(testing?'‹ Pause test':review?'‹ Test report':'‹ Back','back()','quiet')}<b>${esc(deck.label)}</b><small>${pos+1} / ${keys.length}</small></div>
   <div class="${testing?'gkLayout':'gkStudy'}"><section class="panel">
   <div class="gkLine"><small>${testing?'General Awareness · Q'+(pos+1):title(q.topic)+' · '+source}</small>
   ${testing?'':action(pinIcon(g.stars[k])+(g.stars[k]?'Saved':'Save'),'star()','quiet','aria-pressed="'+!!g.stars[k]+'"')}</div>
   ${testing?'':'<h3>'+esc(u.title)+'</h3>'}
   ${!open&&q.fromPYQ?'<p>Rewritten to remove ambiguity. This answer counts only towards your GK practice.</p>':''}
  ${!open&&q.note?'<div class="gkCaution">Unscored · See the source note after you reveal the answer.</div>':''}
   <div class="gkStem">${mathText(joinPaperLines(q.s))}</div>${opts}${feedback}
   <div class="gkLine gkSteps">${action('‹ Prev','jump('+(pos-1)+')','',enabled(pos))+edit+advance}</div>
   ${testing?'':`<details class="gkNote" ${g.notes[k]?'open':''}><summary>My note</summary><textarea aria-label="My note" placeholder="Add a memory cue or correction" maxlength="500" oninput="GKDesk.note(this.value)">${esc(g.notes[k]||'')}</textarea></details>`}
   </section>${palette}</div>`);
  if(move)window.scrollTo(0,0);
  resume()
 }
 return {clarify,setStage,sprint,turn,guideFilter,quickGuide,news,quickSet,flipCell,hideTerms,focusDue,bySubject,home,leave,select,explain,subject,daily,test,queue,browse,lesson,filterBy,list,read,report,reviewTest,back,pick,check,retry,jump,submit,finish,star,note}
})();
