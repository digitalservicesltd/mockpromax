'use strict';
let mapSection=0,showTotal=false;
const reviewFilters=['All','Incorrect','Skipped','Over target','Marked','Changed','Previous year','Stuck','Right → wrong','With notes','Unvisited','Check key','Answer notes','Time away'];
function matchesReview(x,k){
 return !![true,x.score<0,x.a<0,x.slow,x.f,x.c.length>1,x.q.source,stuck(x),x.lost,x.reason||x.note,!current.noChanges&&x.v===0&&x.m===0&&x.a<0,x.reason===6,!!x.q.advice,x.away>0][k]
}
function stuckReasons(x){
 const reasons=[];
 if(x.v>=3)reasons.push(x.v+' visits');
 if(x.c.filter(a=>a[0]>=0).length>=3)reasons.push('3+ choices');
 if(x.activeMs>1.5*x.q.m*1000)reasons.push('Above 1.5× target');
 else if(x.slow&&x.score!==1)reasons.push('Over target without a mark');
 return reasons
}
function stuck(x){return stuckReasons(x).length>0}
function shortcuts(xs){
 const links=[1,2,7,4,8,13].map(k=>{
  const n=xs.filter(x=>matchesReview(x,k)).length;
  return n?btn(reviewFilters[k]+' <b>'+n+'</b>','openQueue('+k+')','filterChip'):''
 }).join('');
 return '<div class="row shortcuts">'+btn('All solutions','openQueue(0)','solid')+links+'</div>'
}
function openQueue(k,section=-1){
 focusJ=section;filter=k;$('#filter').value=String(k);
 if($('#answerSection'))$('#answerSection').value=String(section);
 solutions();
 const el=$('#solutions .solution');
 if(el)el.open=true;
 $('#solutionHead').scrollIntoView({block:'start'})
}
function focusSolution(i){
 const el=$('#sol'+i);
 if(!el)return;
 el.open=true;el.querySelector('summary').focus({preventScroll:true});el.scrollIntoView({block:'start'})
}
function jump(i){
 // Preserve an existing filtered queue when the requested item is already in it.
 if(!$('#sol'+i)){clearFocus();filter=0;$('#filter').value='0';solutions()}
 focusSolution(i)
}
function solutionSteps(rows,n){
 const prev=rows[n-1],next=rows[n+1];
 return '<div class="row between stepper">'+
  btn('← Previous',prev?'focusSolution('+prev.i+')':'','',prev?'':'disabled')+
  btn('Filters',"$('#solutionHead').scrollIntoView()",'quiet')+
  btn('Next →',next?'focusSolution('+next.i+')':'','',next?'':'disabled')+'</div>'
}
function renderTimeMap(){
 const panel=$('#timeMap');if(!panel)return;
 const groups=group(reviewRows,x=>x.q.j),[j,rows]=groups[mapSection];
 const activeKnown=rows.every(x=>x.away!=null&&x.activeMs!=null);
 const active=activeKnown&&!showTotal;
 const ms=x=>active?x.activeMs:x.m;
 const stats=engine.stats(rows),loss=sum(rows.filter(x=>x.score<=0),ms);
 const wrong=rows.filter(x=>x.score<0).length;
 const cards=rows.map(x=>{
  const kind=x.score===1?'right':x.score<0?'wrong':'skipped';
  const state=kind==='skipped'&&!current.noChanges&&x.v===0&&x.m===0?'unvisited':kind;
  const details='Q'+(x.i+1)+' · '+state+' · '+sec(ms(x))+' · '+x.q.t+' · '+x.q.m+'s target'+(x.away?' · '+sec(x.away)+' away':'');
  const mark=x.score===1?'✓':x.score<0?'×':state==='unvisited'?'○':'–';
  const ratio=Math.min(100,100*ms(x)/(x.q.m*1000));
  return btn('<span>Q'+(x.i+1)+' <b>'+mark+'</b></span><strong>'+sec(ms(x))+'</strong><i style="width:'+ratio+'%"></i>',
   'jump('+x.i+')','timeCell '+kind+(stuck(x)?' flagged':''),
   'title="'+esc(details)+'" aria-label="'+esc(details)+'"')
 }).join('');
 const sectionList=groups.length<2?'':'<div class="mapSections">'+groups.map(([s,a],n)=>{
  const issues=a.filter(x=>x.score<0).length;
  return btn(shortName(+s)+(issues?' <b>'+issues+'</b>':''),'mapSection='+n+';renderTimeMap()',n===mapSection?'selected':'',
   'aria-pressed="'+(n===mapSection)+'" aria-label="'+esc(N[s])+', '+issues+' incorrect"')
 }).join('')+'</div>';
 panel.innerHTML=`<div class="row between"><h2>Time by question</h2>
 ${activeKnown?'<div class="row pills">'+tabs(['On screen','Total time'],+showTotal,k=>'showTotal='+!!k+';renderTimeMap()')+'</div>':''}</div>
 ${sectionList}
 <div class="row between mapTitle"><div><strong>${esc(N[j])} · ${stats.net} / ${rows.length}</strong>
 <small>${clock(sum(rows,ms))} ${active?'on screen':'in total'} · ${clock(loss)} on wrong or skipped · ${clock(totalTime(rows,'away'))} away</small></div>
 ${wrong?btn('Review '+wrong+' wrong','openQueue(1,'+j+')','reviewLink'):''}</div>
 <div class="timeGrid">${cards}</div>
 <div class="row mapLegend"><span class="good">✓ Correct</span><span class="red">× Wrong</span><span>– Skipped</span>${current.noChanges?'':'<span>○ Unvisited</span>'}<span class="flagLabel">• Stuck</span></div>
 <small>Choose a question to see the solution. The line fills at its time target.${groups.length>1?' Section counts show wrong answers.':''} ${activeKnown?'On-screen time excludes recorded time away.':'Only total time is available for this section.'}</small>`
}
function bottlenecks(xs){
 const flagged=xs.filter(stuck).sort((a,b)=>b.activeMs-a.activeMs);
 if(!flagged.length)return '';
 return `<section class="panel"><div class="row between"><h2>Where you got stuck</h2>${btn('Review '+flagged.length,'openQueue(7)','reviewLink')}</div>
 <p>Top questions by time on screen. Three visits, three choices, 1.5× the target time or a slow wrong or skipped answer can flag a question.</p>
 <div class="issueList">${flagged.slice(0,6).map(x=>btn(
  '<b>Q'+(x.i+1)+'</b><span>'+esc(N[x.q.j])+' · '+esc(x.q.t)+'<small>'+stuckReasons(x).join(' · ')+'</small></span><strong>'+sec(x.activeMs)+'</strong>'+ic('arrow'),'jump('+x.i+')')).join('')}</div></section>`
}
function review(r){
 nav('review');current=r;reviewRows=engine.detail(r);filter=0;focusJ=-1;showTotal=false;
 const xs=reviewRows,s=engine.stats(xs);
 const groups=group(xs,x=>x.q.j);
 // Show the section with the greatest recorded time lost to wrong or skipped questions first.
 const loss=groups.map(([,a])=>sum(a.filter(x=>x.score<=0),x=>x.activeMs||0));
 mapSection=loss.indexOf(Math.max(...loss));
 setPage(`<div class="row between"><div><h2>${esc(name(paperFor(r)))}</h2><p>${date(r.end)} · ${r.trial?'Trial · unsaved':r.end===r.deadline?'Time expired':'Submitted'} · ${clock(s.time)}</p></div>${btn('Back to library',"nav('library')")}</div>
 ${reportHead(xs,r)}${targetReport(xs,r)}${shortcuts(xs)}
 ${s.time==null?'':'<section class="panel" id="timeMap"></section>'}
 ${bottlenecks(xs)}${reportTiming(xs,r)}
 <div class="panel"><h2>Section breakdown</h2>${byTopic(xs,true)}<p>First to final choice · ${xs.filter(x=>x.won).length} wrong → right · ${xs.filter(x=>x.lost).length} right → wrong</p><details><summary>Topic breakdown</summary>${byTopic(xs)}</details></div>
 <div class="row between" id="solutionHead"><h2>Solutions <small id="solutionCount"></small></h2><div class="row">${sectionFilter(xs)}<select aria-label="Review filter" id="filter" onchange="filter=+this.value;solutions()">${reviewFilters.map((x,i)=>'<option value="'+i+'">'+x+'</option>').join('')}</select>${s.time==null?'':btn('Time map',"$('#timeMap').scrollIntoView()")}</div></div>
 <p class="note">Total time includes revisits and time away. Pace flags subtract recorded time away. Time targets are study estimates.</p><div id="solutions"></div>`);
 renderTimeMap();solutions()
}
