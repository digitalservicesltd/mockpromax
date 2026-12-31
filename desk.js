'use strict';
const $=s=>document.querySelector(s),root=$('#root'),modal=$('#modal');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M3 12h18 M12 3Q4 12 12 21Q20 12 12 3',home:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',history:'M3 4v6h6 M3 10a9 9 0 1 1 2 8 M12 7v5l3 2',stats:'M4 20V9 M10 20V4 M16 20v-7 M22 20V7',book:'M5 4q0-2 2-2h10q2 0 2 2v17l-7-5-7 5z',data:'M3 6c0-5 18-5 18 0s-18 5-18 0v12c0 5 18 5 18 0V6 M3 12c0 5 18 5 18 0',audit:'M6 3h12v18H6z M9 7h6M9 11h6M9 15h3',time:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M12 7v5l3 2',arrow:'M4 12h16m-6-6 6 6-6 6',sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',moon:'M20 15A9 9 0 0 1 9 3a9 9 0 1 0 11 12z',check:'M4 12l5 5L20 6',lock:'M6 10h12v11H6zM8 10V7a4 4 0 0 1 8 0v3',screen:'M3 4h18v13H3z M12 17v3m-4 0h8',reset:'M3 4v6h6M3 10a9 9 0 1 1 2 8',close:'M5 5l14 14M5 19 19 5',down:'M12 3v12m-5-5 5 5 5-5 M4 16v5h16v-5'};
const ic=n=>'<svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[n]+'"/></svg>';
const logo='<span class="brand"><i></i>MockProMax</span>';
const btn=(label,fn,c='',opts='')=>`<button class="${c}" onclick="${esc(fn)}" ${opts}>${label}</button>`;
const box=(title,body)=>`<section class="panel"><h2>${title}</h2>${body}</section>`;
const table=(header,rows)=>`<div class="scroll"><table><thead><tr>${header.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(row=>'<tr>'+row.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;
const pad=n=>String(n).padStart(2,'0'), clock=m=>{if(m==null)return '—';let t=Math.ceil(Math.max(0,m)/1000);return pad(Math.floor(t/60))+':'+pad(t%60)};
const date=t=>new Date(t).toLocaleString('en-IN',{day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit'});
const pct=n=>n==null?'—':n+'%',sec=n=>n==null?'—':(n/1000).toFixed(1)+'s';
const sum=(arr,f)=>arr.reduce((s,x)=>s+f(x),0);
const group=(xs,fn)=>{let out=Object.create(null);xs.forEach(x=>{let k=fn(x);(out[k]||(out[k]=[])).push(x)});return Object.entries(out)};
const tabs=(labels,value,fn)=>labels.map((x,i)=>btn(x,fn(i),value===i?'selected':'')).join('');
const metrics=xs=>'<div class="metrics">'+xs.map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>';
const levels=['Normal','+5%','+10%','PYQ','Revision'],sections=['Part A','Part B','Full paper','Sectional','PYQ pilots'];
let db,engine,state,Q,N,sources,view='library',mockType=0,level=0,sub=0,attempt=null,current=null,reviewRows=[],filter=0,focusJ=-1,scope='*',revJ=0,revType=0,auditJ=0,problem=false,noticeTimer,modeFilter='*';
let storage,gk;
let conflict=false;
function toast(msg){$('#toast').textContent=msg;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#toast').textContent='',3700)}
function save(){
 if(conflict){problem=true;toast('Storage changed in another tab. Export a backup before reloading.');return}
 try{localStorage.setItem(storage,JSON.stringify(state));problem=false}
 catch(e){problem=true;toast('Storage unavailable. Export a backup before closing.')}
}
function download(v,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(v)],{type:'application/json'}));a.download=name+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
}
function backup(){download(state,'MockProMax-V'+(db.release||db.version.slice(-1))+'-backup-'+Date.now())}
function openModal(title,html,viewClass=''){
 modal.className=viewClass;
 modal.innerHTML='<div class="row between"><h2>'+title+'</h2>'+btn(ic('close'),'closeModal()','icon','aria-label="Close"')+'</div>'+html;
 modal.scrollTop=0;
 if(!modal.open){if(modal.showModal)modal.showModal();else modal.setAttribute('open','')}
}
function closeModal(){if(modal.close)modal.close();else modal.removeAttribute('open')}
function theme(){document.body.className=(attempt?'exam ':'')+(state[attempt?'examDark':'dark']?'dark':'');const t=$('#theme');if(t)t.innerHTML=ic(document.body.classList.contains('dark')?'sun':'moon')}
function toggle(){const k=attempt?'examDark':'dark';state[k]=!state[k];if(!attempt||!attempt.trial)save();theme()}
const themeButton=btn('','toggle()','icon','id="theme" aria-label="Switch theme"');
function boot(data){
 storage=data.version==='MP9'?'mockpromax.v9':data.version==='MP8'?'mockpromax.v8':data.version==='MP7'?'mockpromax.v7':data.version==='MP6'?'mockpromax.v6':data.version==='MP5'?'mockpromax.v5':data.version==='MP2'?'mockpromax.v2':'mockpromax.v1';
 db=data;engine=createEngine(data);gk=engine.gk;Q=engine.keys;N=engine.names;sources=Object.fromEntries(db.index.map(x=>[x.id,x]));state=engine.clean();
 try{
  const saved=localStorage.getItem(storage)||
   (data.release>=9?localStorage.getItem('mockpromax.v8'):null)||
   (data.release>=8?localStorage.getItem('mockpromax.v7'):null)||
   (data.release>=7?localStorage.getItem('mockpromax.v6'):null)||
   (data.release>=6?localStorage.getItem('mockpromax.v5'):null)||
   (data.release>=5?localStorage.getItem('mockpromax.v2'):null);
  if(saved)try{state=engine.validate(JSON.parse(saved));for(const r of Object.values(state.active))if(!r.hidden)r.hidden=true}catch(e){conflict=true;throw e}
 }
 catch(e){problem=true;toast('Could not read local records. Check backups in Data.')}
 if(gk){const {data:backupMenu,...base}=screens;screens={...base,gk:['globe','GK Study Centre'],data:backupMenu}}else delete screens.gk;
 expire();nav('library')
}
async function loadPrivate(file){
 try{
  if(!file||file.size>24000000)throw Error();
  const s=await file.text(),m=s.match(/<script id="pack" type="application\/json">([\s\S]*?)<\/script>/);
  if(!m)throw Error();
  const h=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(m[1]));
  const digest=Array.from(new Uint8Array(h),b=>b.toString(16).padStart(2,'0')).join('');
  if(digest!=='dc57e78b53339ef1693f2f902c28e21d69507bcefcbdfaed6f8ccf9401bccdce'&&digest!=='04813e06d7e490af16b02ff77ea72c92602771398d73344afe9a66c3fa821702'&&digest!=='c68f593af0bb3c19bd683d0d4ac1455a4c90695238bf2a86826746011d7a2717'&&digest!=='94881268d10dee2628511e25ca4b215841947d04c1efec58611e5fa5ef27e786'&&digest!=='8214f6d2fb4b830e507207d218aa99b8c8c0fa7252d937dc654a41d0a3a11a24'&&digest!=='7bf43c2bb4f98cca5f51596ffe48709b3f3e9fd9ddfe42ddb7000086d0a3588a'&&digest!=='53e35b7f49e6eeba597292049ccdd5a7d88eea6dba3c6ff5e35c9c4de2943fd9'&&digest!=='dc0d04415314b03a6c4e59765daf58d3d43ac99d8a1dc9d16ef6b1d02a83cd9f'&&digest!=='9eaf8209e93ef717348090b6a55219d84a210b898c35b14e6dea41a9090a4140'&&digest!=='cf2efbe00e4a4fa1d9b34ce0268bb67ae4410c3759079e02362b0e40a1a4aaba')throw Error();
  boot(JSON.parse(m[1]))
 }catch(e){toast('Choose the matching original MockProMax HTML file, or open it directly.')}
}
function startDesk(){
 const d=JSON.parse($('#pack').textContent);
 if(d.version)return boot(d);
 root.innerHTML=`<div class="welcome">${logo}<div class="hero"><canvas></canvas><div><div class="eyebrow">DSSSB &nbsp; / &nbsp; TGT Mathematics</div><h1>Open your practice desk</h1><p>Choose your private MockProMax HTML file. It stays on your device.</p><input type="file" id="packFile" hidden accept=".html" onchange="loadPrivate(this.files[0]);this.value=''">${btn('Choose file '+ic('arrow'),"$('#packFile').click()",'lime')}</div></div><p>For offline use, open the private file directly. Keep using the same browser and location for local records.</p><a href="legacy/index.html">Open the earlier two pilot files</a></div>`;
 art()
}
function art(){
 const canvas=$('canvas');if(!canvas)return;
 const w=canvas.width=1000,h=canvas.height=520,c=canvas.getContext('2d');
 for(let g=0;g<2;g++)for(let i=0;i<=56;i++){
  c.beginPath();
  for(let k=0;k<=110;k++){
   const u=(g?i/56:k/110)*2-1,v=(g?k/110:i/56)*2-1;
   const x=560+345*u-265*v,y=264+88*u+106*v-211*Math.sin((u+.17)*2.45)*Math.cos((v+.17)*1.78)+26*u*u;
   if(k)c.lineTo(x,y);else c.moveTo(x,y)
  }
  c.lineWidth=g?1:1.7;c.strokeStyle=g?'rgba(137,232,205,.34)':'rgba(194,251,135,.68)';c.stroke()
 }
}
let screens={library:['home','Mock library'],history:['history','Attempts'],analysis:['stats','Analysis'],revision:['book','Revision'],audit:['audit','Paper analysis'],data:['data','Data & backup']};
function openMenu(){
 openModal('MockProMax','<div class="phoneNav">'+Object.entries(screens).map(([k,[i,t]])=>btn(ic(i)+t,"nav('"+k+"')",k===view?'selected':'')).join('')+'</div>')
}
function nav(page){
 if(gk&&view==='gk')GKDesk.leave();
 closeModal();view=page;attempt=null;document.documentElement.style.removeProperty('--questionSize');if(page!=='review'){current=null;reviewRows=[]}expire();window.scrollTo(0,0);
 root.innerHTML=`<div class="shell"><aside><div class="row between">${logo}${btn('Menu','openMenu()','menuOpen','aria-label="Open navigation"')}</div><div class="examName"><small>DSSSB</small><b>TGT Mathematics · ${db.revision?'V'+db.release+'.'+db.revision:db.release>=3?'V'+db.release:db.version==='MP2'?'V2':'V1'}</b></div><nav>${Object.entries(screens).map(([k,[i,t]])=>btn(ic(i)+t,"nav('"+k+"')",k===page?'on':'')).join('')}</nav><div class="local">${ic('screen')}<div><b>${problem?'Check storage':'On this device'}</b><small>${problem?'Export a backup':'Local records'}</small></div></div></aside><main><div class="row between top"><h1>${screens[page]?screens[page][1]:'Attempt review'}</h1><div class="row">${btn(ic('down')+' Backup','backup()','quiet backup')}${themeButton}</div></div><div id="page"></div></main></div>`;
 theme();if(screens[page])({library,history:historyView,analysis,revision,audit,gk:GKDesk.home,data:dataView})[page]()
}
const setPage=s=>$('#page').innerHTML=s;
const name=p=>p.label+(p.level<3?' · '+levels[p.level]+' '+pad(p.number):'');
const paperFor=r=>r.paper[0]==='W'?{label:r.freshLevel!=null?(r.topicDrill?'Topic drill':'Unseen drill')+' · '+N[+r.paper.slice(1)]+' · '+levels[r.freshLevel]:'Review · '+N[+r.paper.slice(1)],level:4,refs:r.refs}:engine.get(r.paper);
const subjectPicker=(j,fn)=>`<select aria-label="Subject" onchange="${fn}">${N.map((x,i)=>`<option value="${i}" ${j===i?'selected':''}>${i<5?'A':'B'} · ${x}</option>`).join('')}</select>`;
function seenSet(){return new Set(Object.values(state.seen).flat().map(ref=>Q[ref].id))}
function resumes(){
 return Object.values(state.active).map(r=>`<div class="banner row between resumeCard"><div><b>${name(paperFor(r))}</b> · ${r.rows.filter(x=>x.a>=0).length}/${r.rows.length} answered <small><b data-deadline="${r.deadline}">${countdown(r.deadline-Date.now())} left</b> · ${N[engine.section(r)[r.cur].j]} · Q${r.pos+1}</small></div>${btn('Resume '+ic('arrow'),"resume('"+r.paper+"')",'solid')}</div>`).join('')
}
function freshBanner(){
 if(!(db.release>=3)||mockType!==3)return '';
 const refs=engine.fresh(sub,level,Object.values(state.seen).flat()),id='W'+sub;
 if(!refs.length)return '<p class="note">No fresh set available at this level. Try a different level or use a fixed mock.</p>';
 const intro=state.active[id]?'Finish your open practice in this section to start an unseen drill.':
 'Up to 10 unseen items from the five sectional mocks at this level. One per pattern, except linked passage questions. Saved under Revision.';
 return '<div class="banner row between"><div class="grow"><b>Unseen drill · '+refs.length+' questions</b><small>'+intro+'</small></div>'+
 (state.active[id]?btn('Resume practice',"resume('"+id+"')",'solid'):btn('Practise unseen','launchFresh()','solid','id="freshStart"'))+'</div>'
}
function launchFresh(){
 const refs=engine.fresh(sub,level,Object.values(state.seen).flat());
 if(!refs.length)return library();
 const p=engine.custom(sub,refs);p.freshLevel=level;
 p.label='Unseen drill · '+N[sub]+' · '+levels[level];setup(p.id)
}

function begin(id){
 const trial=$('#trial').checked;
 if(!conflict&&!problem)$('#toast').textContent='';
 if(!trial&&conflict){closeModal();return toast('Reload before starting another saved attempt.')};if(!trial&&state.active[id])return resume(id);
 try{attempt=engine.begin(engine.get(id),Number($('#minutes').value),$('#lock')&&$('#lock').checked,trial,Date.now())}catch(e){$('#minutes').setCustomValidity(e.message);$('#minutes').reportValidity();$('#minutes').oninput=()=>$('#minutes').setCustomValidity('');return}
 if(engine.get(id).freshLevel!=null)attempt.freshLevel=engine.get(id).freshLevel;
 if(engine.get(id).topicDrill)attempt.topicDrill=true;
 zoomIndex=1;strictPanel=$('#minimalTimer').checked;attempt.minimal=strictPanel;if(!trial)state.active[id]=attempt;closeModal();persist();show()
}
function resume(id){
 attempt=state.active[id];closeModal();
 if(!conflict&&!problem)$('#toast').textContent='';
 if(attempt){engine.visibility(attempt,document.hidden,Date.now());strictPanel=!!attempt.minimal;persist();show()}else nav('library')
}
function persist(){
 if(!attempt||attempt.trial)return;
 const id=attempt.paper,refs=state.seen[id]||(state.seen[id]=[]),ref=attempt.refs[attempt.pos];
 if(!refs.includes(ref))refs.push(ref);save()
}
function settle(r,now){
 engine.charge(r,now);r.end=r.at;
 if(!r.trial){delete state.active[r.paper];state.history.unshift(r);save()}
}
function expire(){
 if(!state)return;const now=Date.now();
 for(const r of Object.values(state.active))if(r!==attempt&&now>=r.deadline)settle(r,now)
}
function finish(){
 if(!attempt)return;closeModal();const r=attempt;settle(r,Date.now());attempt=null;review(r)
}
function guard(){if(!attempt)return false;if(Date.now()>=attempt.deadline){finish();return false}return true}
function tick(){
 if(!guard())return;
 const r=attempt,now=Date.now();
 const left=countdown(r.deadline-now);
 for(const el of [$('#left'),$('#checkLeft')])if(el){
  if(el.textContent!==left)el.textContent=left;
  el.classList.toggle('red',r.deadline-now<=60000);
  el.classList.toggle('caution',r.deadline-now<=300000&&r.deadline-now>60000)
 }
 updateClocks(r,now)
}
const labels=['Not visited','Unanswered','Answered','Marked','Answered & marked'];
const statusOf=x=>x.f?(x.a>=0?4:3):x.a>=0?2:x.v?1:0;
function bodyQ(q){
 let s=mathText(q.s);
 if(q.chart){
  const [intro,end]=s.split('\n'),max=Math.max(...q.chart.data.flatMap(r=>r.slice(1)));
  s=intro+'<div class="chart">'+q.chart.data.map(([year,a,b])=>`<div><section>${[a,b].map(n=>'<i style="height:'+n*118/max+'px"><b>'+n+'</b></i>').join('')}</section>${year}</div>`).join('')+'</div><div class="key">'+q.chart.series.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>'+end
 }
 return (q.passage?'<div class="passage">'+esc(q.passage)+'</div>':'')+'<div class="stem">'+s+'</div>'
}
function palette(){
 const r=attempt,s=engine.section(r)[r.cur],rows=r.rows.slice(s.start,s.end);
 $('#count').textContent=rows.filter(x=>x.a>=0).length+'/'+rows.length;
 $('.answeredBar i').style.width=100*rows.filter(x=>x.a>=0).length/rows.length+'%';
 $('#palette').innerHTML=rows.map((x,i)=>btn(s.start+i+1,'move('+(s.start+i)+')','qnum st'+statusOf(x)+(r.pos===s.start+i?' here':''),'aria-label="Question '+(s.start+i+1)+', '+labels[statusOf(x)]+'"')).join('');
 $('#legend').innerHTML=labels.map((t,k)=>'<div class="row"><i class="qnum st'+k+'"></i><span class="grow">'+t+'</span><b>'+rows.filter(x=>statusOf(x)===k).length+'</b></div>').join('')
}
function choose(i){
 if(!guard())return;engine.answer(attempt,i,Date.now());persist();palette();
 document.querySelectorAll('.answers input').forEach((el,j)=>{el.checked=i===j;el.parentElement.classList.toggle('chosen',i===j)})
}
function move(i,ok=false){if(guard()&&engine.go(attempt,i,Date.now(),ok)){closeModal();persist();show()}}
function mark(){if(!guard())return;const r=attempt,x=r.rows[r.pos];x.f=!x.f;persist();if(x.f&&r.pos+1<engine.section(r)[r.cur].end)move(r.pos+1);else show()}
function next(){if(!guard())return;const r=attempt;if(r.pos===r.rows.length-1)confirmEnd();else if(r.pos+1===engine.section(r)[r.cur].end)switchSection(r.cur+1);else move(r.pos+1)}
function leave(){
 if(!guard())return;
 if(attempt.trial)return openModal('Discard trial?','<p>No record will be kept.</p>'+btn('Discard trial',"nav('library')",'danger')+btn('Continue','closeModal()'));
 engine.visibility(attempt,true,Date.now());persist();nav('library');toast(problem?'Storage unavailable. Export a backup.':'Progress saved. The timer continues.')
}
function byTopic(xs,section=false){
 return table([section?'Section':'Topic','Right','Wrong','Skip','Net','Time','Mean'],group(xs,x=>section?N[x.q.j]:N[x.q.j]+' · '+x.q.t).map(([k,rows])=>{
  const s=engine.stats(rows);return [esc(k),s.right,s.wrong,s.skip,s.net,clock(s.time),sec(s.time==null?null:s.time/rows.length)]
 }))
}
function scoreLine(xs){
 const s=engine.stats(xs);return metrics([['Net score',s.net+' / '+xs.length],['Accuracy',pct(s.acc)],['Correct',s.right],['Wrong',s.wrong],['Skipped',s.skip],['Penalty',s.wrong?'−'+s.wrong*.25:'0']])
}
function pin(ref){
 const id=current.paper,arr=state.pins[id]||(state.pins[id]=[]),i=arr.indexOf(ref);
 if(i>=0)arr.splice(i,1);else arr.push(ref);save();$('#pin'+ref).textContent=i>=0?'Save for revision':'Saved · remove'
}
function solutions(){
 const rows=reviewRows.filter(x=>(focusJ<0||x.q.j===focusJ)&&matchesReview(x,filter));
 $('#solutionCount').textContent=rows.length+' of '+reviewRows.length;
 $('#solutions').innerHTML=rows.map((x,n)=>{
  const q=x.q,source=sources[q.source],mark=(state.pins[current.paper]||[]).includes(x.ref);
  return `<details class="solution" id="sol${x.i}"><summary><b>Q${x.i+1} · ${esc(q.t)}</b> <span class="${x.score>0?'good':x.score<0?'red':''}">${x.score>0?'Correct':x.score<0?'Wrong':'Skipped'} · ${sec(x.m)}${x.slow?' · Slow':''}</span></summary>
  <div class="row solutionIntro"><b>${esc(N[q.j])}</b>${x.away?'<span>'+sec(x.activeMs)+' on screen</span>':''}${stuck(x)?'<span class="flagLabel">'+stuckReasons(x).join(' · ')+'</span>':''}</div>
  ${bodyQ(q)}${q.o.map((o,j)=>'<div class="choice '+(j===q.k?'good':x.a===j?'red':'')+'">'+('ABCD'[j])+'. '+mathText(o)+(x.a===j?' · Your choice':'')+(j===q.k?' · Correct':'')+'</div>').join('')}
  <div class="runTimes">First visit · ${sec(x.first)} &nbsp; Returns · ${sec(eventsFor(x).revisit)} &nbsp; Away · ${sec(x.away)} &nbsp; Δ marks · ${x.c.length?signed(eventsFor(x).delta):'—'}</div>
  ${solutionBody(q,x)}${gk&&gk.cards[q.source]?'<details><summary>GK study note</summary>'+GKDesk.explain(q.source,false)+'</details>':''}${mistakeNote(x)}
  ${q.check&&!q.audit?'<div class="checkNote"><b>'+esc(q.check)+'</b> · '+esc(methods[q.check])+'</div>':''}
  <p>${source?'Previous Year Question'+(q.tr?' · translated':q.typed?' · retyped or clarified':'')+' · '+source.shift+' 2025 · PDF '+source.file+' · p. '+source.page+' · Q'+source.num+' · '+source.id:q.origin?'Practice archive · '+q.origin+' · supplied key':'Generated practice'} ${q.hard?' · Stretch':''}</p>
  <p>Target ${q.m}s · ${current.noChanges?"—":x.v} ${x.v===1?'visit':'visits'} · ${x.f?'Marked · ':''}${x.c.map(([a,t])=>(a<0?'Cleared':'ABCD'[a])+(t==null?'':' at '+clock(t))).join(' → ')}</p>
  ${current.trial?'':btn(mark?'Saved · remove':'Save for revision',"pin('"+x.ref+"')",'','id="pin'+x.ref+'"')}${solutionSteps(rows,n)}</details>`
 }).join('')||'<p>No matching questions.</p>'
}
function historyView(){
 const rows=state.history.map((r,i)=>[date(r.end),name(paperFor(r)),engine.stats(engine.detail(r)).net+' / '+r.rows.length,clock(engine.stats(engine.detail(r)).time),btn('Review','review(state.history['+i+'])')+btn('Delete','deleteOne('+i+')','quiet')]);
 setPage(resumes()+box('Submitted attempts',rows.length?table(['When','Mock','Score','Time',''],rows):'<p>Submitted mocks will appear here. Trials stay out of history.</p>'))
}
function deleteOne(i){
 const record=state.history[i];
 openModal('Delete this attempt?','<p>'+name(paperFor(record))+' · '+date(record.end)+'. The score and its breakdown will be removed. Saved questions and seen records remain.</p>'+btn('Delete','confirmDelete()','danger'));
 $('#modal button.danger').onclick=()=>{state.history=state.history.filter(x=>x!==record);save();nav('history')}
}
function analysis(){
 const ids=[...new Set(state.history.map(r=>r.paper))];
 if(!ids.includes(modeFilter))modeFilter='*';
 const runs=selectedRuns(),all=runs.flatMap(engine.detail);
 if(!runs.length&&state.history.length)return setPage(comparisonControls(ids)+box('No attempts in this group','<p>Select another group or choose All.</p>'));
 if(!all.length)return setPage(readinessPanel([])+box('Performance','<p>Submit a saved attempt to see your time, accuracy and score trends.</p>'+btn('Choose a mock',"nav('library')",'solid')));
 const sorted=group(all,x=>N[x.q.j]+' · '+x.q.t).map(([k,rs])=>({k,s:engine.stats(rs),w:rs.filter(x=>x.score<0).length,over:rs.filter(x=>x.slow).length,count:rs.length})).sort((a,b)=>(b.w-a.w)||(b.over-a.over));
 const latest=runs.slice(0,12).reverse();
 setPage(`${comparisonControls(ids)}${readinessPanel(runs)}${overallReport(all,runs)}
 ${box('Net score trend',`<div class="trend">${latest.map(r=>{const pc=percentNet(r);return btn('<strong>'+pc+'%</strong><i style="height:'+Math.max(3,Math.abs(pc))+'px"></i><small>'+new Date(r.end).toLocaleDateString('en-IN',{day:'numeric',month:'short'})+'</small>','review(state.history['+state.history.indexOf(r)+'])',pc<0?'red':'good','title="'+name(paperFor(r))+'"')}).join('')}</div><p>Latest ${latest.length} attempts, oldest first. Bar height shows the size of the percentage. Red shows a negative score. Percentages include the penalty. Select an attempt to review it.</p>`)}
 ${box('Section totals',byTopic(all,true))}
 ${box('Topics to review',table(['Topic','Questions','Accuracy','Wrong','Skipped','Slow','Net'],sorted.map(x=>[esc(x.k),x.count,pct(x.s.acc),x.w,x.s.skip,x.over,x.s.net])))}
 ${box('Longest wrong or skipped answers',table(['Mock','Question','Topic','Time',''],runs.flatMap(r=>engine.detail(r).filter(x=>x.score<=0&&x.m>0).map(x=>({r,x}))).sort((a,b)=>b.x.m-a.x.m).slice(0,15).map(({r,x})=>[name(paperFor(r)),x.i+1,x.q.t,sec(x.m),btn('Open','review(state.history['+state.history.indexOf(r)+']);jump('+x.i+')')])))}
 ${btn('Export detailed results','exportResults()')}`)
}
function exportResults(){
 download(selectedRuns().map(r=>({name:name(paperFor(r)),end:r.end,...engine.stats(engine.detail(r)),questions:engine.detail(r).map(x=>({number:x.i+1,section:N[x.q.j],topic:x.q.t,id:x.q.id,selection:x.a+1,correct:x.q.k+1,net:x.score,ms:x.m,onScreenMs:x.away==null?null:x.activeMs,stuckReasons:stuckReasons(x),visits:x.v,changes:x.c,awayMs:x.away,firstVisitMs:x.first,mistake:causes[x.reason]||null,note:x.note,sourceId:x.q.source}))})),'MockProMax-analysis')
}
function revision(){
 const latest=new Map();
 state.history.forEach(r=>{if(!r.hideWeak)for(const x of engine.detail(r))if(x.q.j===revJ&&!latest.has(x.q.id))latest.set(x.q.id,x)});
 const pool=revType===3?Object.values(state.pins).flat().filter(k=>Q[k].j===revJ):Array.from(latest.values()).filter(x=>[x.score<0,x.slow,x.score===0,false,stuck(x)][revType]).map(x=>x.ref);
 const refs=Array.from(new Map(pool.map(r=>[Q[r].id,r])).values());
 setPage(`<div class="row between">${subjectPicker(revJ,'revJ=+this.value;revision()')}<div class="row pills">${tabs(['Wrong','Slow','Skipped','Saved','Stuck'],revType,i=>'revType='+i+';revision()')}</div></div>`+box(refs.length+' questions',`<p>Based on the latest eligible response per question. Practice up to 20 at a time.</p>${refs.length?btn('Practice '+Math.min(20,refs.length)+' questions','runRevision()','solid')+table(['Topic','Question'],refs.map(k=>[esc(Q[k].t),esc(Q[k].s.slice(0,80))])):'<p>No questions here yet.</p>'}`));
 window.runRevision=()=>{const id='W'+revJ;if(state.active[id])return resume(id);setup(engine.custom(revJ,refs.slice(0,20)).id)}
}
function earlierAudit(){
 const j=auditJ,rows=db.index.filter(x=>x.section===N[j]),shifts=group(rows,x=>x.shift);
 const topic=group(rows,x=>x.topic).sort((a,b)=>b[1].length-a[1].length);
 setPage(`<div class="row between"><h2>November 2025 · 9 shifts</h2>${subjectPicker(j,'auditJ=+this.value;audit()')}</div>
 ${metrics([['Papers',9],['Questions','1,800'],['In section',rows.length],['Per shift',rows.length/9]])}
 ${box('Observed topic mix',table(['Primary topic','Total','Mean per shift','Range'],topic.map(([k,list])=>{const ns=shifts.map(([key,a])=>a.filter(x=>x.topic===k).length);return [k,list.length,(list.length/9).toFixed(2),Math.min(...ns)+' – '+Math.max(...ns)]})))}
 ${box('How to read the numbers','<p>Topic labels are study estimates. GK, languages and teaching use text matching, so incomplete PDF text may affect counts. Time and difficulty estimates are approximate. The index contains the marked PDF choices, not a verified final answer key.</p><p>Normal uses practice models. +5% and +10% add 5 or 10 stretch items per 100. Some templates, archived passages and questions repeat. The two 10-question blocks share the stretch allocation. “Seen” matches question, answer and passage, even when distractors change.</p>')}
 ${box('Reasoning key comparison','<p>101 aligned keys · 48 differences · 31 requiring text checks. Pilot solutions use the marked PDF options after review.</p><details><summary>Inspect differences</summary>'+table(['Shift','Page','ID','Archive','PDF'],db.index.filter(x=>x.comparison==='Different').map(x=>[x.shift,x.page,x.id,x.old,x.key]))+'</details>')}
 ${btn('Export all 1,800 references',"download(db.index,'MockProMax-index')")}
 <details><summary>Question references · ${N[j]}</summary>${table(['Shift','PDF','Page','Q','ID','Topic','Estimate','Time'],rows.map(x=>[x.shift,x.file,x.page,x.num,x.id,x.topic,x.level,x.seconds+'s']))}</details>`)
}
function resetFor(id){scope=id;nav('data')}
function recordSummary(profile){
 const notes=sum(profile.history,r=>r.rows.filter(x=>x.note||x.reason).length);
 return [profile.history.length,Object.keys(profile.active).length,new Set(Object.values(profile.pins).flat()).size,notes,...(gk?[Object.keys(profile.gk.log).length,profile.gk.tests.length,Object.keys(profile.gk.stars).length,Object.keys(profile.gk.notes).length,profile.gk.run?1:0]:[])]
}
const recordLabels=['Submitted','In progress','Bookmarked','Notes or labels','GK reviewed','GK tests','GK saved','GK notes','GK in progress'];
function restorePreview(input,next){
 const pending=Object.values(next.active),expired=pending.filter(r=>r.deadline<=Date.now()).length;
 const editions={MP1:'V1',MP2:'V2–V4',MP5:'V5',MP6:'V6',MP7:'V7',MP8:'V8',MP9:'V9'};
 const old=recordSummary(state),incoming=recordSummary(next);
 return '<p>Restoring this '+editions[input.version]+' backup will replace your current records and settings.</p>'+
  table(['Records','Current','Backup'],recordLabels.slice(0,old.length).map((label,i)=>[label,old[i],incoming[i]]))+
  (pending.length?'<p>Original deadlines still apply. '+expired+' already expired and will be submitted on restore.</p>':'')+
  '<div class="row restoreActions">'+btn('Cancel','closeModal()')+btn('Export current','backup()')+btn('Restore','','danger')+'</div>'
}
function dataView(){
 const ids=[...new Set([...Object.keys(state.active),...state.history.map(x=>x.paper),...Object.keys(state.pins),...Object.keys(state.seen),...Object.keys(engine.catalog),scope])].filter(k=>k!=='*');
 const label=id=>id[0]==='W'?'Review · '+N[+id.slice(1)]:name(engine.get(id));
 const fields=[['active','Unfinished attempts'],['history','Submitted scores and answer details'],['time','Timing details only'],['changes','Answer changes, marks and visit counts'],['notes','Mistake labels and notes'],['weak','Existing entries in automatic revision queues'],['pins','Questions saved for revision'],['seen','Seen-question records']];
 if(gk&&scope==='*')fields.push(['gkProgress','GK study progress and review dates'],['gkStars','GK saved questions'],['gkNotes','GK personal notes'],['gkTests','GK finished tests and timings'],['gkRun','GK unfinished test']);
 if(scope==='*')fields.push(['theme','Theme settings'],['targets','Personal score targets']);
 setPage(box('Your local records',metrics(recordSummary(state).map((n,i)=>[recordLabels[i],n]))+`<p>${db.version==='MP9'?'V9 imports V8 GK and mock progress. V2–V7 backups start with a fresh GK centre. Export first to keep your current records. ':db.version==='MP8'?'V8 restores V2–V7 mock backups. Earlier backups start with a fresh GK centre. Export V8 to keep both GK and mocks. ':db.version==='MP7'?'V7 can restore V2 through V6 backups. Attempts retain their original questions. V7 saves separately. ':db.version==='MP6'?'V6 can restore backups from V2 through V5. It keeps your old attempts and saves new records separately. ':db.version==='MP5'?'Use Export backup before changing devices or versions. V2, V3 and V4 backups can be restored here. Previous attempts keep their original questions. V5 saves separately. ':db.version==='MP2'?'V2 and V3 backups can be imported into V4. Keep a backup from the original version. Use the original file to review V1 records. ':''}Keep using the same browser profile and file location. Clearing browser data can erase records. Export before moving or replacing the app.</p><div class="row">${btn(ic('down')+' Export backup','backup()','solid')}${btn('Restore backup',"$('#restore').click()")}</div>`)+box('Selective reset',`<label>Apply to<select onchange="scope=this.value;dataView()"><option value="*">${gk?'All mocks and GK study':'All mocks'}</option>${ids.map(id=>'<option value="'+id+'" '+(id===scope?'selected':'')+'>'+label(id)+'</option>').join('')}</select></label><p>Only checked items will be removed. Scores depend on submitted answers. Deleting them also removes their timing and automatic analysis. Extracted sections have separate records.</p>${fields.map(([k,v])=>'<label class="check"><input type="checkbox" name="erase" value="'+k+'">'+v+'</label>').join('')}<div class="row">${btn('Review reset','askReset()','danger')}${btn('Select everything',"document.querySelectorAll('[name=erase]').forEach(el=>el.checked=true)")}</div>`))
}
function askReset(){
 const selected=Array.from(document.querySelectorAll('[name=erase]:checked'));
 if(!selected.length)return toast('Select what to reset first.');
 openModal('Confirm reset','<p>'+esc($('#page select').selectedOptions[0].textContent)+'</p><ul>'+selected.map(x=>'<li>'+esc(x.parentElement.textContent)+'</li>').join('')+'</ul><div class="row">'+btn('Keep data','closeModal()')+btn('Export first','backup()')+btn('Reset selected','','danger')+'</div>');
 $('#modal .danger').onclick=()=>{if(conflict){closeModal();return toast('Reload to get the latest records first.')}engine.erase(state,scope,selected.map(x=>x.value));save();nav('data');toast(problem?'Changes only in memory. Export a backup.':'Selected records reset.')}
}
$('#restore').onchange=async function(){
 const file=this.files[0];this.value='';if(!file)return;
 try{
  if(file.size>16000000)throw Error();
  const input=JSON.parse(await file.text());
  if(input&&['MP1','MP2','MP5','MP6','MP7','MP8','MP9'].includes(input.version)&&input.version!==db.version&&!(input.version==='MP2'&&db.release>=5)&&!(input.version==='MP5'&&db.release>=6)&&!(input.version==='MP6'&&db.release>=7)&&!(input.version==='MP7'&&db.release>=8)&&!(input.version==='MP8'&&db.release>=9))return toast('Use the original HTML that created this backup.');
  const next=engine.validate(input);for(const r of Object.values(next.active))r.hidden=true;
  if(attempt)return;
  openModal('Replace local records?',restorePreview(input,next));
  $('#modal .danger').onclick=()=>{try{localStorage.setItem(storage,JSON.stringify(next))}catch(e){closeModal();return toast('Restore failed. Storage unavailable or full.')};conflict=false;problem=false;state=next;scope='*';nav('library');toast('Backup restored.')}
 }catch(e){toast('Could not restore. Choose a valid MockProMax backup.')}
};
function recordVisibility(hidden){
 if(!attempt||!guard())return;
 engine.visibility(attempt,hidden,Date.now());persist()
}
window.addEventListener('pagehide',()=>recordVisibility(true));
window.addEventListener('pageshow',()=>recordVisibility(document.hidden));
document.addEventListener('visibilitychange',()=>recordVisibility(document.hidden));
window.addEventListener('storage',e=>{if(e.key===storage||e.key===null){conflict=true;problem=true;toast('Records changed elsewhere. Export this tab before reloading. Automatic saves stopped.')}});
setInterval(()=>{if(attempt)tick();else if(state&&Object.values(state.active).some(r=>Date.now()>=r.deadline)){expire();if(view==='library')library();if(view==='history')historyView()}
 else if(state&&(view==='library'||view==='history'))refreshResumes()},500);
const probe=document.createElement("div");probe.style.cssText="display:flex;flex-direction:column;row-gap:1px;position:absolute";probe.innerHTML="<div></div><div></div>";document.body.appendChild(probe);if(probe.scrollHeight===0)document.documentElement.className="noGap";probe.remove();
startDesk();
