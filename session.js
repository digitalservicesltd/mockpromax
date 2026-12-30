'use strict';
let zoomIndex=1,strictPanel=false;
function mathText(txt){
 return esc(txt).replace(/\^\(([^()\n]{1,38})\)|\^([−\-]?\d+(?:\.\d+)?)/g,(s,x,y)=>'<sup>'+(x||y)+'</sup>')
}
function resizeText(step){
 zoomIndex=Math.max(0,Math.min(3,zoomIndex+step));
 document.documentElement.style.setProperty('--questionSize',[16,18,21,24][zoomIndex]+'px');
 if($('#fontDown')){$('#fontDown').disabled=zoomIndex<=0;$('#fontUp').disabled=zoomIndex>=3}
}
function examHelp(){
 openModal('Exam controls',clockBadge()+`<p>Choose an option to record it immediately. “Mark & next” keeps the answer for scoring. Clear response removes the selection.</p>
 <p>${attempt.locked?'Confirm a section lock to continue. Locked sections cannot be reopened.':'Use the blue tabs to move between sections.'} The countdown continues while this window is open and when you leave the test.</p>
 ${table(['Key','Action'],[['1 – 4','Choose an option'],['C','Clear response'],['M','Mark and advance, or unmark'],['← / →','Previous / next within section'],['P','Question palette'],['?','Help']])}
 <label class="check"><input type="checkbox" ${strictPanel?'checked':''} onchange="strictPanel=this.checked;attempt.minimal=strictPanel;persist();closeModal();show()"> Exam focus · hide question and section clocks</label>
 ${btn('Return to exam','closeModal()','blue')}`)
}
function fullWindow(){
 if(document.fullscreenElement)return document.exitFullscreen().catch(()=>toast('Use your browser full-screen control.'));
 if(!document.documentElement.requestFullscreen)return toast('Use the browser full-screen control.');
 document.documentElement.requestFullscreen().catch(()=>toast('Use your browser full-screen control.'))
}
function questionGrid(){
 const s=engine.section(attempt)[attempt.cur],list=attempt.rows.slice(s.start,s.end);
 openModal(esc(N[s.j])+' · question palette',clockBadge()+'<div class="quickGrid">'+list.map((x,i)=>btn(s.start+i+1,'move('+(s.start+i)+')','qnum st'+statusOf(x)+(attempt.pos===s.start+i?' here':''),'aria-label="Question '+(s.start+i+1)+', '+labels[statusOf(x)]+'"')).join('')+'</div><div class="compactKey">'+labels.map((t,i)=>'<span><i class="qnum st'+i+'"></i>'+t+'</span>').join('')+'</div>'+btn('Return to exam','closeModal()')+btn('Submit test','confirmEnd()','blue'))
}
function updateClocks(r,now){
 const t=Math.min(now,r.deadline),x=r.rows[r.pos],delta=Math.max(0,t-r.at);
 if($('#spent'))$('#spent').textContent=clock(x.m+delta);
 if($('#sectionTime')){
  const s=engine.section(r)[r.cur];
  $('#sectionTime').textContent=clock(sum(r.rows.slice(s.start,s.end),z=>z.m)+delta);
 }
 if($('#remainingBar'))$('#remainingBar').style.width=Math.max(0,100*(r.deadline-t)/(r.deadline-r.start))+'%';
}
function shortName(j){return ['Reasoning','General Awareness','Numerical Ability','English','Hindi','D1','D2','D3','D4','D5','Teaching'][j]}
function show(){
 if(!guard())return;
 const r=attempt,x=r.rows[r.pos],q=engine.item(r,r.pos),ss=engine.section(r),s=ss[r.cur],last=r.pos===s.end-1,end=r.pos===r.rows.length-1;
 const row=ss.map((g,k)=>btn((k<r.cur&&r.locked?ic('lock'):'')+shortName(g.j),'switchSection('+k+')',k===r.cur?'on':'','title="'+esc(N[g.j])+'" '+(r.locked&&(k<r.cur||k>r.cur+1)?'disabled':''))).join('');
 const group=r.refs.map((ref,i)=>q.passage&&Q[ref].passage===q.passage?i+1:0).filter(Boolean);
 const range=group.length>1&&group[group.length-1]===group[0]+group.length-1?'Q'+group[0]+'–'+group[group.length-1]:'Q'+(r.pos+1);
 const reading=q.passage?'<div class="readBlock"><small>'+range+' · '+(q.j===4?'गद्यांश':'Read the passage')+'</small><div class="passage" tabindex="0">'+esc(q.passage)+'</div></div>':'';
 const oldPassage=$('.readBlock .passage')&&$('.readBlock .passage').textContent;
 const blockScroll=$('.readBlock')?$('.readBlock').scrollTop:0;
 const oldScroll=$('.readBlock .passage'),top=oldScroll&&oldScroll.textContent===q.passage?oldScroll.scrollTop:0;
 root.innerHTML=`<div class="examShell">
 <header><div class="row examTitle">${logo}<span>${r.trial?'Trial · ':''}${name(paperFor(r))}</span></div><div class="row examActions">
 <div class="examClock" role="timer" aria-label="Time remaining">${ic('time')}<small>Time left</small><b id="left"></b></div>
 ${btn('?','examHelp()','icon','title="Instructions and keyboard shortcuts" aria-label="Exam instructions"')}
 ${btn('⛶','fullWindow()','icon expand','title="Toggle full screen" aria-label="Full screen"')}
 ${themeButton}${btn(r.trial?'End trial':'Save & exit','leave()','quiet')}</div></header>
 <div class="deadline"><i id="remainingBar"></i></div>
 <div class="tabs" aria-label="Sections">${row}</div>
 <div class="examGrid"><section class="paper">
 <div class="sectionStrip"><div><strong>${s.j<5?'Part A':'Part B'} &nbsp; / &nbsp; ${esc(N[s.j])}</strong><small>${ss.length>1?'Section '+(r.cur+1)+' of '+ss.length+' · ':''}${r.locked?'Sequential lock':'Free navigation'}</small></div>
 <div class="row"><div class="sectionTimer" ${strictPanel?'hidden':''}>Section <b id="sectionTime"></b></div>
 <div class="fontTools">${btn('A−','resizeText(-1)','','id="fontDown" aria-label="Smaller text"')}${btn('A+','resizeText(1)','','id="fontUp" aria-label="Larger text"')}</div>
 ${btn('Grid','questionGrid()','gridToggle')}</div></div>
 <div class="row between qtop"><b>Question ${r.pos+1} <small>of ${r.refs.length}</small></b>
 <div class="row">${q.source?'<span class="tag">Previous Year Question'+(q.tr?' · Translated':'')+'</span>':''}<span class="credit">+1</span><span class="debit">−0.25</span>
 <span class="spentLabel" ${strictPanel?'hidden':''}>This question <b id="spent"></b></span></div></div>
 <article lang="${q.j===4?'hi':'en'}" class="${reading?'readingPair':''}">${reading}<div class="solveArea">
 ${bodyQ({...q,passage:null})}<div class="answers" role="radiogroup" aria-label="Answer choices">${q.o.map((v,i)=>`<label class="${x.a===i?'chosen':''}"><input type="radio" name="ans" value="${i}" ${x.a===i?'checked':''} onchange="choose(${i})"><b>${'ABCD'[i]}.</b><span>${mathText(v)}</span></label>`).join('')}</div></div></article>
 <footer>${btn('Previous','move('+(r.pos-1)+')','',r.pos===(r.locked?s.start:0)?'disabled':'')}
 ${btn(x.f?'Remove mark':'Mark & next','mark()','mark')}${btn('Clear response','choose(-1)','','id="clearChoice"')}
 <span class="grow"></span>${btn(end?'Review & submit':last&&r.locked?'Lock & next':'Save & next '+ic('arrow'),'next()','blue nextTask')}</footer></section>
 <section class="palettePanel"><div class="candidateBlock"><strong>Question palette</strong><div class="row between"><span>${esc(N[q.j])}</span><b id="count"></b></div><div class="answeredBar"><i></i></div></div>
 <div id="palette"></div><div id="legend"></div><div class="submitBase">${btn('Submit test','confirmEnd()','blue wide')}<small>${r.trial?'Trial · no attempt saved':problem||conflict?'Backup recommended':'Answers saved on this device'}</small></div></section></div></div>`;
 theme();resizeText(0);palette();tick();
 if(!attempt)return;
 const bar=$('.tabs'),el=$('.tabs .on');bar.scrollLeft=Math.max(0,el.offsetLeft-bar.clientWidth/2+el.offsetWidth/2);
 if(top&&$('.readBlock .passage'))$('.readBlock .passage').scrollTop=top;
 if(reading&&$('.readBlock')&&q.passage===oldPassage) $('.readBlock').scrollTop=blockScroll;
 window.scrollTo(0,0);
}
document.addEventListener('keydown',e=>{
 if(!attempt||modal.open||e.ctrlKey||e.altKey||e.metaKey||e.repeat||e.isComposing||e.target.closest&&e.target.closest('textarea,select,input:not([type=radio])'))return;
 const key=e.key.toLowerCase(),s=engine.section(attempt)[attempt.cur];
 if(/^[1-4]$/.test(key))choose(+key-1);
 else if(key==='c')choose(-1);
 else if(key==='m')mark();
 else if(key==='p')questionGrid();
 else if(key==='?')examHelp();
 else if(key==='arrowleft'||key==='arrowright'){
  const pos=attempt.pos+(key==='arrowleft'?-1:1);
  if(pos>=s.start&&pos<s.end)move(pos);
 }else return;
 e.preventDefault()
})

function countdown(ms){
 const s=Math.max(0,Math.ceil(ms/1000));
 return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(pad).join(':')
}
function clockBadge(){
 return '<div class="row between checkClock"><span>Time left</span><b id="checkLeft">'+countdown(attempt.deadline-Date.now())+'</b></div>'
}
// Question links use the same engine.go boundary checks as the main palette.
function flaggedList(r,s){
 const groups=[['Marked',x=>x.f],['Unanswered',x=>!x.f&&x.v&&x.a<0],['Not visited',x=>!x.f&&!x.v]];
 const rows=r.rows.slice(s.start,s.end);
 return groups.map(([label,test])=>{
  const buttons=rows.map((x,i)=>test(x)?btn(s.start+i+1,'move('+(s.start+i)+')','qnum st'+statusOf(x),
   'aria-label="Return to question '+(s.start+i+1)+', '+labels[statusOf(x)]+'"'):'').filter(Boolean);
  if(!buttons.length)return '';
  return '<div class="flagRow"><b>'+label+' · '+buttons.length+'</b><div>'+buttons.join('')+'</div></div>'
 }).join('')
}
function switchSection(k){
 if(!guard())return;
 const r=attempt,ss=engine.section(r),s=ss[r.cur];
 if(!ss[k]||k===r.cur)return;
 if(!r.locked)return move(ss[k].start);
 if(k!==r.cur+1)return;
 const rows=r.rows.slice(s.start,s.end),answered=rows.filter(x=>x.a>=0).length;
 const todo=flaggedList(r,s);
 openModal('Lock '+esc(N[s.j])+'?',clockBadge()+
  `<p><b>${answered} of ${rows.length} answered</b> · ${rows.filter(x=>x.f&&x.a>=0).length} answered and marked</p>
  ${todo?'<small>Select a number to return to the question.</small>'+todo:''}
  <p>Locking this section is final. You cannot return during this attempt. Marked answers count.</p>
  <div class="row between lockActions">${btn('Stay here','closeModal()')}${btn(ic('lock')+' Lock & enter '+esc(N[ss[k].j]),'move('+ss[k].start+',true)','blue')}</div>`)
}
function confirmEnd(){
 if(!guard())return;
 const r=attempt,ss=engine.section(r);
 const summary=ss.map((s,k)=>{
  const a=r.rows.slice(s.start,s.end),b=a.filter(x=>x.a>=0).length;
  const target=x=>x.f||x.a<0;
  const first=a.findIndex(target),pos=s.start+Math.max(0,first),label=esc(shortName(s.j));
  const link=r.locked&&r.cur!==k?'<span class="blocked">'+label+'<small>'+(k<r.cur?'Locked':'Ahead')+'</small></span>':
   btn(label,'move('+pos+')','reviewLink','title="Return to Q'+(pos+1)+'"');
  return [link,b+'/'+a.length,a.length-b,a.filter(x=>x.f).length]
 });
 const ahead=r.locked&&r.cur+1<ss.length?'<p class="red">Submitting now ends the whole paper, including '+(r.rows.length-ss[r.cur].end)+' questions in later sections.</p>':'';
 openModal('Submit the entire test?',clockBadge()+ahead+
  '<div class="examTotals">'+table(['Section','Answered','Blank','Marked'],summary)+'</div>'+
  '<small>Select an open section to return. All selected answers count.</small>'+
  '<div class="row between endActions">'+btn('Return to test','closeModal()')+btn('Submit now','finish()','blue')+'</div>')
}
