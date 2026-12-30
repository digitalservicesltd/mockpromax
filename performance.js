'use strict';
const causes=['Unlabelled','Concept gap','Calculation','Misread','Guessed','Time pressure','Check key'];
const totalTime=(rows,key)=>rows.every(x=>x[key]!=null)?sum(rows,x=>x[key]):null;
const median=vs=>{const a=vs.slice().sort((x,y)=>x-y);return a.length?(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2:null};
const signed=n=>(n>0?'+':'')+n;
function eventsFor(x){
 const choices=x.c.filter(a=>a[0]!==-1);
 const first=choices[0];
 return {delta:first?x.score-(first[0]===x.q.k?1:-.25):0,
  revisit:x.m!=null&&x.first!=null?Math.max(0,x.m-x.first):null,
  excess:x.activeMs==null?null:Math.max(0,x.activeMs-x.q.m*1000),
  switches:choices.filter((v,i)=>i&&v[0]!==choices[i-1][0]).length}
}
function summarise(xs){
 const graded=engine.stats(xs),a=xs.map(x=>({...x,...eventsFor(x)}));
 const medianAttempt=median(a.filter(x=>x.a>=0&&x.m!=null).map(x=>x.m));
 const revisit=totalTime(a,'revisit'),away=totalTime(a,'away');
 const leak=graded.time==null?null:sum(a.filter(x=>x.score<=0),x=>x.m);
 const swing=sum(a,x=>x.delta);
 return {...graded,revisit,away,medianAttempt,leak,swing}
}
function solutionBody(q,x){
 const steps=q.e.split('\n').filter(Boolean),urls=[...new Set((q.refs||[]).map(k=>(db.references||{})[k]).filter(x=>/^https:\/\//.test(x)))];
 const hindi=q.j===4||(!Number.isInteger(q.j)&&/[ऀ-ॿ]/.test(q.s));
 return `<div class="explain" lang="${hindi?'hi':'en'}"><div class="row between"><strong>${hindi?'हल':'Worked solution'}</strong>
 <small>${q.difficulty?({E:'Easy',M:'Moderate',H:'Hard'}[q.difficulty]+' · '):''}${q.m}s target</small></div>
 <ol>${steps.map(s=>'<li>'+mathText(s)+'</li>').join('')}</ol>
 <div class="answerKey"><b>${hindi?'उत्तर':'Answer'} · ${'ABCD'[q.k]}</b> ${mathText(q.o[q.k])}</div>
 ${auditDetail(q)}
 ${urls.length?'<div class="row refLinks">'+urls.map(url=>'<a rel="noreferrer noopener" target="_blank" href="'+esc(url)+'">'+esc(new URL(url).hostname.replace(/^www\./,''))+' ↗</a>').join('')+'</div>':''}</div>`
}
function mistakeNote(x){
 if(current.trial)return '';
 return `<details class="notes"><summary>${x.reason||x.note?'Edit note · '+esc(causes[x.reason||0]):'Add a mistake label or note'}</summary>
 <div class="row"><select aria-label="Mistake reason" onchange="updateNote(${x.i},'reason',+this.value)">${causes.map((v,i)=>'<option value="'+i+'" '+(i===x.reason?'selected':'')+'>'+v+'</option>').join('')}</select><small>Saved only on this device</small></div>
 <textarea maxlength="500" aria-label="Revision note" placeholder="What should you remember next time?" oninput="updateNote(${x.i},'note',this.value)">${esc(x.note||'')}</textarea></details>`
}
function updateNote(i,k,v){
 if(!current||current.trial||!['note','reason'].includes(k))return;
 current.rows[i][k]=v;reviewRows[i][k]=v;save();
 const item=$('#sol'+i+' .notes summary');if(item)item.textContent='Edit note · '+causes[current.rows[i].reason||0]
}
function sectionFilter(xs){
 const secs=[...new Set(xs.map(x=>x.q.j))];
 return secs.length<2?'':'<select aria-label="Filter section" id="answerSection" onchange="focusJ=+this.value;solutions()"><option value="-1">All sections</option>'+secs.map(j=>'<option value="'+j+'">'+esc(N[j])+'</option>').join('')+'</select>'
}
function clearFocus(){focusJ=-1;if($('#answerSection'))$('#answerSection').value='-1'}
function partSplit(xs){
 const list=[['Part A',q=>q.j<5],['Part B',q=>q.j>=5],['Mathematics',q=>q.j>=5&&q.j<=9],['Teaching',q=>q.j===10]];
 return list.map(([n,pred])=>[n,xs.filter(x=>pred(x.q))]).filter(([,a])=>a.length&&a.length<xs.length)
}
// Goals are optional and only used for complete papers and parts.
function editTargets(){
 const values=state.targets||[];
 openModal('Personal score targets',`<p>Set net marks out of 100 for each part. The full-paper goal is their sum. These are your practice goals.</p>
 <form onsubmit="event.preventDefault();applyTargets(false)">
 ${['Part A','Part B'].map((n,i)=>'<label>'+n+'<input required id="target'+i+'" type="number" min="0" max="100" step="0.25" value="'+(values[i]==null?'':values[i])+'"></label>').join('')}
 <div class="row"><button type="submit" class="solid">Save targets</button><button type="button" onclick="applyTargets(true)">Clear targets</button></div></form>`)
}
function applyTargets(clear){
 if(conflict)return toast('Reload before editing saved data.');
 if(clear)delete state.targets;
 else state.targets=[$('#target0').valueAsNumber,$('#target1').valueAsNumber];
 save();closeModal();
 if(view==='review')review(current);else if(view==='library')library();else analysis()
}
function targetLabel(){
 return btn(state.targets?'Target · '+(state.targets[0]+state.targets[1])+' / 200':'Set score target','editTargets()','quiet')
}
function targetReport(xs,r){
 if(r.trial||!(/^(?:A|B|Full)\d+$/.test(r.paper)))return '';
 const goals=state.targets,full=r.paper[0]==='F';
 if(!goals)return '<div class="row between"><small>Compare this score with your own goal.</small>'+targetLabel()+'</div>';
 const target=full?goals[0]+goals[1]:goals[r.paper[0]==='A'?0:1];
 const result=engine.stats(xs),gap=target-result.net;
 const fix=Math.min(result.wrong,Math.ceil(gap/1.25)),more=Math.ceil(Math.max(0,gap-fix*1.25));
 const suggestion=gap<=0?'Target met by '+(-gap)+' marks.':
  'One route to your target is to get '+[fix?fix+' wrong':'',more?more+' skipped':''].filter(Boolean).join(' and ')+' response'+(fix+more===1?'':'s')+' correct.';
 const parts=full?goals.map((g,i)=>'Part '+('AB'[i])+' '+signed(engine.stats(xs.filter(x=>i?x.q.j>=5:x.q.j<5)).net-g)).join(' · '):'';
 return '<div class="row between goalPanel"><div class="grow"><b>'+signed(-gap)+' vs goal of '+target+'</b> &nbsp; '+parts+'<small>'+suggestion+'</small></div>'+targetLabel()+'</div>'
}
function percentNet(r){
 const n=engine.stats(engine.detail(r)).net;
 return Math.round(10000*n/r.rows.length)/100
}

function reportHead(xs,r){
 const s=summarise(xs),last=state.history.find(y=>y.paper===r.paper&&y!==r&&y.end<r.end&&r.paper[0]!=='W');
 const diff=last?s.net-engine.stats(engine.detail(last)).net:null;
 const parts=partSplit(xs);
 return `<div class="scoreHero"><div><div class="eyebrow">NET SCORE</div><h1>${s.net} <span>/ ${xs.length}</span></h1>
 <div>${diff==null?'Penalty · −'+s.wrong*.25:signed(diff)+' vs previous attempt on this mock'}</div></div>
 <div class="resultGraph"><div class="scoreRail">${[s.right,s.wrong,s.skip].map(n=>'<i style="width:'+100*n/xs.length+'%"></i>').join('')}</div>
 <div class="row"><span>${s.right} correct</span><span>${s.wrong} wrong</span><span>${s.skip} skipped</span></div></div>
 <div><small>Accuracy</small><strong>${pct(s.acc)}</strong><small>${s.right+s.wrong} attempted</small></div></div>
 ${parts.length?'<div class="partBreak">'+parts.map(([label,a])=>{const p=engine.stats(a);return '<div><small>'+label+'</small><b>'+p.net+' / '+a.length+'</b><small>'+clock(p.time)+' · '+pct(p.acc)+' accuracy</small></div>'}).join('')+'</div>':''}
 <div class="row between reviewActions"><small>${s.wrong} wrong · ${s.wrong*.25} marks deducted · ${s.wrong*1.25} marks between wrong and correct</small>${btn(ic('down')+' Attempt CSV','attemptCSV()')}</div>`
}
function reportTiming(xs,r){
 const s=summarise(xs),spent=xs.filter(x=>x.score<=0&&x.m>0).sort((a,b)=>b.m-a.m);
 const groups=group(xs,x=>N[x.q.j]);
 const sorted=xs.map(x=>({...x,...eventsFor(x)})).filter(x=>x.excess>0||x.delta||x.v>1).sort((a,b)=>b.excess-a.excess||a.delta-b.delta);
 const onFirst=xs.filter(x=>x.c.some(a=>a[0]>=0));
 const mean=s.time==null?null:s.time/xs.length;
 const target=r.deadline&&r.start?(r.deadline-r.start)/xs.length:null;
 const timeCells=groups.map(([label,rs])=>{
  const m=summarise(rs),budget=target==null?null:target*rs.length;
  return [esc(label),clock(m.time),clock(budget),sec(m.medianAttempt),clock(m.revisit),clock(m.away),clock(m.leak),rs.some(x=>x.c.length)?signed(m.swing):"—"]
 });
 return box('Time and answer changes',metrics([['Median · attempted',sec(s.medianAttempt)],['Revisits',clock(s.revisit)],['Away',clock(s.away)],['Wrong + skipped',clock(s.leak)],['Choice impact',onFirst.length?signed(s.swing):'—']])+
 (spent.length?'<p>Review first · '+spent.slice(0,3).map(x=>btn('Q'+(x.i+1)+' · '+sec(x.m),'jump('+x.i+')','questionLink')).join(' ')+' Longest time on wrong or skipped questions.</p>':'')+
 table(['Section','Time','Equal share','Median','Revisits','Away','Wrong + skip','Δ marks'],timeCells)+
 '<p>Equal share uses '+sec(target)+' per question. Actual mean was '+sec(mean)+'. Away time counts toward the deadline and may overlap a revisit. Over-target time excludes recorded time away. Δ marks compares the first non-empty choice with the final response. A dash means timing or choice data is unavailable.</p>'+
 (sorted.length?'<details><summary>Inspect revisits, changed scores and time above target · '+sorted.length+'</summary>'+table(['Question','Topic','First visit','Returns','Away','Over target','Δ marks'],sorted.map(x=>[btn('Q'+(x.i+1),'jump('+x.i+')','questionLink'),esc(x.q.t),sec(x.first),sec(x.revisit),sec(x.away),sec(x.excess),x.c.length?signed(x.delta):"—"]))+'</details>':'')+
 '<details><summary>Difficulty breakdown</summary>'+table(['Estimated','Count','Accuracy','Median','Net'],group(xs,x=>x.q.difficulty||'Unrated').map(([label,rs])=>{const m=summarise(rs);return [label,rs.length,pct(m.acc),sec(m.medianAttempt),m.net]}))+'</details>')
}
function attemptCSV(){
 const rows=[['Test','Section','Question','Topic','Level','Source ID','Choice','Correct','Net','Visits','Total s','First visit s','Return s','Away s','Target s','Change in marks','Reason','Note','On screen s','Stuck indicators']];
 const seconds=n=>n==null?'':(n/1000).toFixed(3);
 for(const x of reviewRows){
  const f=eventsFor(x);
  rows.push([name(paperFor(current)),N[x.q.j],x.i+1,x.q.t,x.q.difficulty||'',x.q.source||'','ABCD'[x.a]||'Skipped','ABCD'[x.q.k],x.score,current.noChanges?"":x.v,seconds(x.m),seconds(x.first),seconds(f.revisit),seconds(x.away),x.q.m,x.c.length?f.delta:"",causes[x.reason||0],x.note||'',x.away==null?'':seconds(x.activeMs),stuckReasons(x).join(' / ')])
 }
 const encode=v=>'"'+(typeof v==='string'?v.replace(/^[\s]*[=+\-@]/,"'$&"):String(v)).replace(/"/g,'""')+'"';
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.map(encode).join(',')).join('\r\n')],{type:'text/csv;charset=UTF-8'}));a.download='MockProMax-attempt-'+current.end+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
let compareMode='all',compareLevel='all';
const runGroup=r=>r.paper[0]==='W'?'revision':r.paper.includes('.')?'section':r.paper.startsWith('Full')?'full':({A:'a',B:'b',S:'section',P:'pilot'})[r.paper[0]];
function selectedRuns(){
 return state.history.filter(r=>(modeFilter==='*'||modeFilter===r.paper)&&(compareMode==='all'||compareMode===runGroup(r))&&(compareLevel==='all'||+compareLevel===(r.freshLevel==null?paperFor(r).level:r.freshLevel))).sort((a,b)=>b.end-a.end)
}
function comparisonControls(ids){
 const entry=(value,label,active)=>'<option value="'+esc(value)+'" '+(value===active?'selected':'')+'>'+esc(label)+'</option>';
 return `<div class="row compare">
 <select aria-label="Test group" onchange="compareMode=this.value;modeFilter='*';analysis()">${Object.entries({all:'All types',full:'Full papers',a:'Part A',b:'Part B',section:'Sectional',pilot:'PYQ pilots',revision:'Revision'}).map(([k,n])=>entry(k,n,compareMode)).join('')}</select>
 <select aria-label="Difficulty group" onchange="compareLevel=this.value;modeFilter='*';analysis()">${entry('all','All levels',compareLevel)+levels.slice(0,3).map((l,i)=>entry(String(i),l,compareLevel)).join('')}</select>
 <select id="which" aria-label="Filter attempts" onchange="modeFilter=this.value;analysis()">${entry('*','All matching mocks',modeFilter)+ids.filter(id=>state.history.some(r=>r.paper===id&&(compareMode==='all'||runGroup(r)===compareMode)&&(compareLevel==='all'||(r.freshLevel==null?paperFor(r).level:r.freshLevel)===+compareLevel))).map(id=>entry(id,name(paperFor(state.history.find(r=>r.paper===id))),modeFilter)).join('')}</select>
 ${btn('Reset filters',"modeFilter='*';compareMode=compareLevel='all';analysis()",'quiet')}</div>`
}
let reviewBuckets=[];
function overallReport(xs,runs){
 const errors=xs.filter(x=>x.reason||x.note);
 const use=xs.filter(x=>x.c.length);
 const summary=summarise(xs);
 const output=metrics([['Attempts',runs.length],['Average net %',Math.round(10000*sum(runs,r=>engine.stats(engine.detail(r)).net/r.rows.length)/runs.length)/100+'%'],['Accuracy',pct(summary.acc)],['Median · attempted',sec(summary.medianAttempt)],['Changed score',use.some(x=>x.c.length)?signed(summary.swing):'—']]);
 const seen=new Set(),recent=[];
 for(const r of runs)if(!r.hideWeak)for(const x of engine.detail(r))if(!seen.has(x.q.id)){seen.add(x.q.id);recent.push(x)}
 const pool=group(recent.filter(x=>x.score<0||(x.slow&&x.v>0)||x.reason),x=>N[x.q.j]+' · '+x.q.t).map(([topic,a])=>({topic,a,n:a.filter(x=>x.score<0).length,loss:sum(a,x=>x.score<0?1.25:0),excess:sum(a,x=>eventsFor(x).excess||0)}));
 reviewBuckets=pool.sort((x,y)=>y.n-x.n||y.excess-x.excess).slice(0,8);
 return output+box('Priority practice',reviewBuckets.length?table(['Topic','Wrong','Over target','Questions',''],reviewBuckets.map(({topic,a,n,excess},i)=>[esc(topic),n,a.some(x=>x.m!=null)?clock(excess):'—',a.length,'<div class="row inlinePractice">'+btn('Retry','retryTopic('+i+')','open')+drillAction(a,i)+'</div>']))+'<p>Uses the latest eligible response to each item in these results. Wrong answers rank first, followed by time above target. Retry repeats up to 20 items in this section. New questions uses unseen items on the same topic when available.</p>':'<p>No wrong, slow or labelled items in the selected attempts.</p>')+
 (errors.length?box('Mistake log',table(['Reason','Items','Wrong','Time'],group(errors,x=>causes[x.reason||0]).map(([k,a])=>[k,a.length,a.filter(x=>x.score<0).length,clock(engine.stats(a).time)]))+'<details><summary>Read notes</summary>'+runs.map(r=>engine.detail(r).filter(x=>x.note).map(x=>'<p>'+btn(name(paperFor(r))+' · Q'+(x.i+1),'review(state.history['+state.history.indexOf(r)+']);jump('+x.i+')','questionLink')+' '+esc(x.note)+'</p>').join('')).join('')+'</details>'):'')
}
function retryTopic(i){
 const {a}=reviewBuckets[i],j=a[0].q.j;
 if(state.active['W'+j])return openModal('Revision in progress','<p>Finish your current revision in '+esc(N[j])+' before starting a new one.</p>'+btn('Resume',"resume('W"+j+"')",'blue'));
 const refs=a.slice().sort((x,y)=>x.score-y.score||y.m-x.m).slice(0,20).map(x=>x.ref);
 setup(engine.custom(j,refs).id)
}
