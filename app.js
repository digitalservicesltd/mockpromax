'use strict';
const $=s=>document.querySelector(s), main=$('main'), head=$('header'), dlg=$('dialog');
let {index:catalog,questions:qs}=JSON.parse($('#bank').textContent);
let subject,pilotFormat,storageKey,sectionNumber;
let saved={history:[],active:null,light:false,examLight:true},memoryOnly=false,mode='home',s,report;
function persist(){if(!storageKey)return;try{localStorage.setItem(storageKey,JSON.stringify(saved))}catch{memoryOnly=true}}
function clock(ms){const sec=Math.ceil(ms/1000);return [Math.floor(sec/60),sec%60].map(x=>String(x).padStart(2,'0')).join(':')}
const seconds=ms=>(ms/1000).toFixed(1)+'s', labels=['Unvisited','Unanswered','Answered','Marked','Answered & marked'], classes=['','skipped','answered','marked','both'];
const status=r=>r.mark?(r.a?4:3):r.a?2:r.visits?1:0;
const button=(label,fn,cls='')=>`<button class="${cls}" onclick="${fn}">${label}</button>`;
const dataTable=(h,rows)=>'<div class="scroll"><table><thead><tr>'+h.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const metrics=rows=>'<div class="metrics">'+rows.map(([a,b,c])=>`<div class="panel"><small>${a}</small><div class="metric ${c||''}">${b}</div></div>`).join('')+'</div>';
const group=(arr,key)=>arr.reduce((m,v)=>{(m[v[key]]??=[]).push(v);return m},{});
function theme(){document.body.className=(mode==='exam'?'exam ':'')+(saved[mode==='exam'?'examLight':'light']?'light':'');$('#theme').textContent=document.body.classList.contains('light')?'☾  Dark':'☀  Light'}
function toggle(){const k=mode==='exam'?'examLight':'light';saved[k]=!saved[k];persist();theme()}
function frame(page){
 mode=page;window.scrollTo(0,0);
 head.innerHTML='<div class="brand"><i class="mark"></i>MockProMax</div>'+(page==='exam'?`<strong>${subject}</strong><div class="row"><small>Time left</small><span id="left" class="clock"></span></div>`:
 '<nav>'+[['Practice','home'],['Attempts','historyView'],['Paper audit','audit']].map(([n,f])=>button(n,f+'()',page===f?'sel':'')).join('')+'</nav>')+'<button id="theme" onclick="toggle()"></button>';
 theme()
}
function graphic(){
 const c=$('canvas'),g=c.getContext('2d');g.translate(440,310);
 for(let i=0;i<92;i++){g.beginPath();g.ellipse(0,0,264,103+i*.36,i*Math.PI/92,0,Math.PI*2);g.strokeStyle='hsla('+(248+i*.42)+',98%,84%,.55)';g.lineWidth=1.4;g.stroke()}
 for(let i=0;i<108;i++){g.rotate(Math.PI/54);g.fillStyle='#dbd7ff';g.fillRect(279,0,i%9?4:12,1.4)}
}
function info(r){const correct=r.rows.filter((x,i)=>x.a===qs[i].key).length,attempt=r.rows.filter(x=>x.a).length,wrong=attempt-correct;return {correct,attempt,wrong,score:correct-.25*wrong,accuracy:attempt?(100*correct/attempt).toFixed(1)+'%':'—',time:r.end-r.start}}
function historyTable(n){
 if(!saved.history.length)return '<p>Your score and question breakdown will appear here after submission.</p>';
 return dataTable(['Submitted','Net / 20','Accuracy','Time',''],saved.history.slice(0,n).map((r,i)=>{const v=info(r);return [new Date(r.end).toLocaleString('en-IN'),v.score,v.accuracy,clock(v.time),button('Review','review('+i+')')]}))
}
function home(){
 frame('home');
 main.innerHTML=`<div class="cap">DSSSB · TGT Mathematics</div><h1 style="margin-top:6px">Practice desk</h1>
 <div class="grid"><section class="panel hero"><canvas width="800" height="620" aria-hidden="true"></canvas>
 <div><div class="cap">Part A &nbsp; / &nbsp; Section ${sectionNumber}</div><h1>${subject}</h1><p>20 previous year questions<br>9 shifts · November 2025</p></div>
 <form class="row" onsubmit="event.preventDefault();start()"><input aria-label="Minutes" type="number" id="minutes" min="1" max="120" value="${pilotFormat.minutes}" required><label for="minutes">min</label><button class="primary">Start mock &nbsp; →</button></form></section>
 <section class="panel"><h2>Before you start</h2><hr class="rule"><div class="row between"><span>Correct</span><b class="good">+1.00</b></div><div class="row between"><span>Incorrect</span><b class="bad">−0.25</b></div><div class="row between"><span>Skipped</span><b>0</b></div><hr class="rule"><small>Selections save immediately. Marked answers count. The clock keeps running if you leave. The test submits at zero.</small></section></div>
 <section class="panel"><div class="row between"><h2>Recent attempts</h2>${button('View all','historyView()')}</div>${historyTable(3)}</section>
 <div class="row between space">${typeof showImport==='function'?button('Switch mock','location.reload()'):''}<small>${memoryOnly?'Storage unavailable. Keep this tab open.':'Offline pilot · Attempts stay in this browser.'}</small>${button('Explore topic weights →','audit()')}</div>`;
 graphic()
}
function historyView(){frame('historyView');main.innerHTML='<div class="row between"><h1>'+subject+' attempts</h1>'+ (saved.history.length?button('Export attempts','download(saved.history,\'attempts.json\')'):'')+'</div><div class="panel space">'+historyTable(saved.history.length)+'</div>'}
function download(v,name){let link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify(v,null,2)],{type:'application/json'}));link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)}
function audit(){
 frame('audit');const a=catalog.filter(x=>x.section==='Reasoning'),sample=catalog.filter(x=>x.section===subject),topics=Object.entries(group(sample,'topic')).sort((x,y)=>y[1].length-x[1].length);
 main.innerHTML=`<h1>Paper audit</h1><p>November 2025 · Nine supplied papers, each with 200 unique question IDs.</p>
 ${metrics([['PDF questions','1,800'],['Part A','900'],['Part B','900'],['HTML entries','980']])}
 <div class="panel"><h2>${subject} weightage</h2><p>One primary topic per question. Counts are observed across nine shifts. Each new paper can vary.</p>
 ${dataTable(['Topic','Total / 180','Per shift','Min – max','Pilot / 20'],topics.map(([k,list])=>{const values=Object.keys(group(sample,'shift')).map(t=>list.filter(x=>x.shift===t).length);return [k,`<div class="row">${list.length}<div class="bar" style="width:80px"><i style="width:${list.length/topics[0][1].length*100}%"></i></div></div>`,(list.length/9).toFixed(2),Math.min(...values)+' – '+Math.max(...values),qs.filter(x=>x.topic===k).length]}))}</div>
 <section class="panel space"><h2>Reasoning answer audit</h2><p>All four option texts must match in order after removing whitespace. The older HTML answers are compared with green marks in the supplied PDFs. This checks alignment, not official final keys.</p>
 ${dataTable(['November 2025','PDF no.','Same key','Different key','Check text'],Object.entries(group(a,'shift')).map(([k,list])=>[k,list[0].file,...['Same','Different','Check text'].map(t=>list.filter(r=>r.comparison===t).length)]).concat([['Total','9',101,48,31]]))}
 <details><summary>Inspect 48 answer differences</summary>${dataTable(['Shift','Q','PDF page','Question ID','Old option','PDF option'],a.filter(x=>x.comparison==='Different').map(x=>[x.shift,x.num,x.page,x.id,x.old,x.key]))}</details></section>
 <section class="panel space"><h2>Source inventory</h2><p>Order in every PDF</p>
 ${dataTable(['Section','Part','Per paper','Across shifts'],Object.entries(group(catalog,'section')).map(([k,list],i)=>[k,i<5?'A':'B',list.length/9,list.length]))}
 <p>The nine HTML files contain 180 reasoning entries, 200 each in arithmetic, Hindi and English, and two 100-question Part A tests. Overlap is possible. Only reasoning keys were compared.</p><p>This file includes topic labels for ${catalog.filter(x=>x.topic).length} questions. Solutions cover the selected 20. Page numbers locate question IDs.</p>${button('Export source index','download(catalog,\'source-index.json\')')}</section>`
}
function start(){
 let now=Date.now();s=saved.active={sectionState:ExamFormat.session(pilotFormat.mode),start:now,deadline:now+Number($('#minutes').value)*60000,at:now,pos:0,rows:qs.map((q,i)=>({id:q.id,a:0,mark:false,ms:0,visits:i?0:1,changes:[]}))};persist();frame('exam');show()
}
function account(){
 let now=Math.min(Date.now(),s.deadline);s.rows[s.pos].ms+=Math.max(0,now-s.at);s.at=now;
}
function guard(){if(!saved.active)return false;if(Date.now()>=s.deadline){finish();return false}return true}
function promptBody(q){
 if(!q.chart)return q.stem;
 const {series,data}=q.chart,colors=['#4183c4','#d45b4f'];
 const [intro,question]=q.stem.split('\n');
 const summary=data.map(([year,a,b])=>year+' — '+series[0]+' '+a+', '+series[1]+' '+b).join('. ');
 const top=Math.ceil(Math.max(...data.flatMap(row=>row.slice(1)))/50)*50;
 const y=n=>194-152*n/top;
 const grid=Array.from({length:top/50+1},(_,i)=>`<path d="M39 ${y(i*50)}H417" stroke="var(--line)"/><text x="34" y="${y(i*50)+4}" text-anchor="end">${50*i}</text>`).join('');
 const key=series.map((label,i)=>`<rect x="${101+134*i}" y="5" width="12" height="12" rx="2" fill="${colors[i]}"/><text x="${119+134*i}" y="16">${label}</text>`).join('');
 const bars=data.map(([year,...values],i)=>{
  const cx=77+75*i;
  const pair=values.map((n,j)=>`<rect x="${cx-25+26*j}" y="${y(n)}" width="24" height="${194-y(n)}" fill="${colors[j]}"/><text x="${cx-13+26*j}" y="${y(n)-5}">${n}</text>`).join('');
  return `<g text-anchor="middle">${pair}<text x="${cx}" y="212">${year}</text></g>`
 }).join('');
 return `${intro}<svg role="img" aria-label="${summary}" style="display:block;width:min(100%,490px);margin:12px auto" viewBox="0 0 425 220" fill="currentColor" font-size="12">${key}${grid}${bars}</svg>${question}`
}
function show(){
 if(!guard())return;
 const q=qs[s.pos],r=s.rows[s.pos];window.scrollTo(0,0);
 main.innerHTML=`<div class="test"><section class="panel paper"><div class="row between"><strong>Question ${s.pos+1} of 20</strong><div class="row"><span class="pill">Previous Year Question${q.translated?' · Translated':''}</span><small id="spent"></small></div></div>
 <div class="stem">${promptBody(q)}</div><div class="choices">${q.options.map((o,i)=>`<label><input type="radio" name="answer" ${r.a===i+1?'checked':''} onchange="choose(${i+1})">${o}</label>`).join('')}</div>
 <div class="actions"><button onclick="go(${s.pos-1})" ${!s.pos?'disabled':''}>Previous</button>${button('Clear response','choose(0)')}${button(r.mark?'Remove mark':'Mark & next','mark()','accent')}<div class="grow"></div>${button(s.pos===19?'Save & finish':'Save & next →',s.pos===19?'confirmEnd()':'go('+(s.pos+1)+')','primary')}</div></section>
 <aside class="panel"><div class="row between"><h3>Question palette</h3><small id="count"></small></div><div id="palette" class="palette"></div><div class="legend"></div><hr class="rule"><small>+1 correct &nbsp; −0.25 wrong<br>Marked answers are scored.</small>${button('Submit test','confirmEnd()','primary wide space')}</aside></div>`;
 palette();tick()
}
function palette(){
 $('#count').textContent=s.rows.filter(x=>x.a).length+'/20 answered';
 $('#palette').innerHTML=s.rows.map((r,i)=>button(i+1,'go('+i+')',classes[status(r)]+(i===s.pos?' current':''))).join('');
 $('.legend').innerHTML=labels.map((t,i)=>`<div class="row between"><span><i class="dot ${classes[i]}"></i>${t}</span><b>${s.rows.filter(x=>status(x)===i).length}</b></div>`).join('')
}
function choose(a){if(!guard())return;account();const r=s.rows[s.pos];if(r.a!==a)r.changes.push({from:r.a,to:a,at:s.at-s.start});r.a=a;persist();if(!a)document.querySelectorAll('.choices input').forEach(x=>x.checked=false);palette()}
function go(i){if(!guard()||!ExamFormat.canOpen(s.sectionState,i)||i===s.pos)return;account();s.pos=i;s.rows[i].visits++;persist();show()}
function mark(){if(!guard())return;const r=s.rows[s.pos];r.mark=!r.mark;persist();if(r.mark&&s.pos<19)go(s.pos+1);else show()}
function tick(){
 if(!qs||!saved.active||!guard())return;
 const left=s.deadline-Date.now();$('#left').textContent=clock(Math.max(0,left));$('#left').classList.toggle('bad',left<60000);$('#spent').textContent='On question '+clock(s.rows[s.pos].ms+Date.now()-s.at)
}
function confirmEnd(){
 if(!guard())return;const {answered:done,skipped,marked}=ExamFormat.stats(s.sectionState,s.rows)[0];
 dlg.innerHTML=`<h2>Submit this attempt?</h2><p>${done} answered · ${skipped} skipped · ${marked} marked for review. The timer is still running.</p><div class="row between">${button('Return to test','dlg.close()')}${button('Submit now','finish()','primary')}</div>`;dlg.showModal()
}
function finish(){
 if(!saved.active)return;account();s.end=s.at;saved.history.unshift(s);saved.active=null;persist();dlg.close();review(0)
}
function review(i){
 frame('review');report=saved.history[i];const r=report,v=info(r);
 const rows=r.rows.map((x,j)=>({...x,topic:qs[j].topic,n:j+1,net:x.a?x.a===qs[j].key?1:-.25:0,extra:Math.max(0,x.ms-qs[j].target*1000)}));
 const slow=[...rows].sort((a,b)=>b.ms-a.ms)[0];
 const lost=rows.filter(x=>x.net<0&&x.changes[0]?.to===qs[x.n-1].key),won=rows.filter(x=>x.net>0&&x.changes[0]?.to!==qs[x.n-1].key);
 const missed=rows.filter(x=>x.net<=0).reduce((sum,x)=>sum+x.ms,0);
 main.innerHTML=`<div class="row between"><h1>${subject} review</h1>${button('Back to practice','home()')}</div><p>${new Date(r.end).toLocaleString('en-IN')} · ${r.end===r.deadline?'Time expired':'Submitted'} · ${clock(v.time)} of ${clock(r.deadline-r.start)}</p>
 ${metrics([['Net / 20',v.score,'accent'],['Correct',v.correct,'good'],['Incorrect',v.wrong,'bad'],['Skipped',20-v.attempt],['Accuracy',v.accuracy],['Penalty',v.wrong?'−'+v.wrong*.25:'0']])}
 <section class="panel"><h2>Time by question</h2><p>Green = correct · Red = incorrect · Grey = skipped. Select a bar to see the solution.</p>
 <div style="display:flex;align-items:end;gap:1%;height:135px">${rows.map(x=>`<button aria-label="Question ${x.n}, ${seconds(x.ms)}" title="Q${x.n} · ${seconds(x.ms)}" style="width:4%;padding:0;font-size:11px;border:none;background:none" onclick="jump(${x.n})"><div style="height:${Math.max(4,104*x.ms/Math.max(1,slow.ms))}px;border-radius:3px;background:var(--${x.net>0?'good':x.net<0?'bad':'muted'})"></div>${x.n}</button>`).join('')}</div>
 <div class="notice">Longest visit total · Q${slow.n} · ${slow.topic} · ${seconds(slow.ms)}<br>Time on wrong or skipped questions · ${clock(missed)}<br>First to final answer · ${won.length} wrong → right · ${lost.length} right → wrong</div>
 <small>Time includes revisits and time away with the question open. Each wrong answer costs 0.25 marks or 1.25 relative to a correct answer.</small></section>
 <details><summary>Topic performance</summary>${dataTable(['Topic','Right / total','Net','Time','Mean'],Object.entries(group(rows,'topic')).map(([k,list])=>{const t=list.reduce((n,x)=>n+x.ms,0);return [k,list.filter(x=>x.net>0).length+' / '+list.length,list.reduce((n,x)=>n+x.net,0),seconds(t),seconds(t/list.length)]}))}</details>
 <div class="row between space"><h2>Solutions</h2><select aria-label="Review filter" id="filter" onchange="solutions()"><option>All questions</option><option>Incorrect</option><option>Skipped</option><option>Slow</option><option>Marked</option><option>Changed</option></select></div>
 <p>Time targets are practice estimates. Slow means over target.</p><div id="solutions"></div>`;
 solutions()
}
function jump(n){$('#filter').selectedIndex=0;solutions();let d=$('#r'+n);d.open=true;d.scrollIntoView({block:'start'})}
function solutions(){
 const f=$('#filter').selectedIndex;
 $('#solutions').innerHTML=report.rows.map((r,i)=>{
 const q=qs[i],correct=r.a===q.key,slow=r.ms>q.target*1000;
 if(![true,r.a&&!correct,!r.a,slow,r.mark,r.changes.length>1][f])return '';
 return `<details id="r${i+1}" class="review"><summary><span class="row between"><b>Q${i+1} · ${q.topic}</b><span class="${r.a?correct?'good':'bad':'sub'}">${r.a?correct?'Correct':'Incorrect':'Skipped'} &nbsp; ${seconds(r.ms)} ${slow?' · Slow':''}</span></span></summary>
 <div class="stem">${promptBody(q)}</div>${q.options.map((o,j)=>`<div class="${q.key===j+1?'good':r.a===j+1?'bad':''}">${j+1}. ${o} ${r.a===j+1?' · Your choice':''}${q.key===j+1?' · Correct':''}</div>`).join('')}<div class="notice">${q.solution}</div>
 <p>Target ${q.target}s · ${r.visits} visits · ${r.mark?'Marked for review · ':''}Selections ${r.changes.map(x=>x.to||'cleared').join(' → ')||'none'}</p>
 <small>Previous Year Question${q.translated?' · English translation':''} · ${q.shift} (2025) · PDF ${q.file}, p. ${q.page}, Q${q.num} · ID ${q.id}</small></details>`
 }).join('')||'<p>No questions match this filter.</p>'
}
function openDesk(){
 if (!qs) return showImport();
 subject=qs[0].section;
 const order=ExamFormat.layout('A').sections;
 const section=order.find(x=>x.title===subject);
 if(!section || qs.length!==section.count || qs.some(q=>q.section!==subject)) throw Error('Invalid section');
 sectionNumber=String(order.indexOf(section)+1).padStart(2,'0');
 pilotFormat=ExamFormat.layout(section.id);
 storageKey='last-nail.'+section.id+'.2025.v1';
 document.title='MockProMax · '+subject;
 try{saved=JSON.parse(localStorage.getItem(storageKey))||saved}catch{memoryOnly=true}
 if (saved.active) {
  s=saved.active;s.sectionState??=ExamFormat.session(pilotFormat.mode);frame('exam');show()
 } else home()
}
openDesk()
setInterval(tick,250);
window.addEventListener('pagehide',()=>{if(s&&saved.active){account();persist()}})
document.addEventListener('visibilitychange',()=>{if(saved.active)tick()})
