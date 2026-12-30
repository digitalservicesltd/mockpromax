'use strict';
// The reader only holds a transient selection. The exam engine and its records stay separate.
const paperPageSize=20;
let paperReader=null,paperPage=0,readerCache=null;
function paperText(text){
 return text.replace(/\[\[[0-9a-f]{14}\]\]/g,' ').replace(/\*\*/g,'').replace(/\s+/g,' ').trim()
}
function paperLookup(){
 if(readerCache&&readerCache.bank===db.pyq)return readerCache;
 const search=new Map(),worked=sourceItems();
 for(const r of db.index){
  const item=db.pyq[r.id];
  const words=[r.id,r.topic,r.chapter,r.micro,r.method,r.kind,r.pre,...item.a,...(item.en||[])];
  search.set(r.id,paperText(words.join(' ')).toLowerCase())
 }
 readerCache={bank:db.pyq,search,worked};
 return readerCache
}
function paperResults(){
 const term=paperText(refQuery).toLowerCase(),{search,worked}=paperLookup();
 return db.index.filter(r=>r.section===N[auditJ]&&(!refTopic||r.topic===refTopic)&&
  (!sourceOnly||worked.has(r.id))&&(!difficulty||r.level===difficulty)&&
  (!paperShift||r.shift===paperShift)&&(!term||search.get(r.id).includes(term)))
}
function showPaperIndex(){
 const list=db.index.filter(r=>r.section===N[auditJ]),{worked}=paperLookup();
 const topics=[...new Set(list.map(r=>r.topic).concat(refTopic?[refTopic]:[]))].sort();
 const count=list.filter(r=>worked.has(r.id)).length;
 const all=Object.keys(db.pyq).length;
 $('#auditBody').innerHTML=`<section class="panel pyqIndex">
 <div class="row between"><div><h2>${esc(N[auditJ])} · ${list.length} PYQs</h2>
 <small>${countText(all)} questions across all sections · 9 shifts · November 2025</small></div>
 ${btn(ic('down')+' Full index · CSV','indexCSV(false)')}</div>
 <div class="pyqFilters">
 <input type="search" id="qLookup" placeholder="Search text, topic or ID" aria-label="Find questions in this section" value="${esc(refQuery)}" oninput="refQuery=this.value;renderIndex()">
 ${selectMenu('All topics',topics,refTopic,'refTopic=this.value;renderIndex()')}
 ${selectMenu('All shifts',allShifts(),paperShift,'paperShift=this.value;renderIndex()')}
 ${selectMenu('All levels',['E','M','H'],difficulty,'difficulty=this.value;renderIndex()')}
 ${btn('Clear','changeLens(1)','quiet')}</div>
 <div class="row between pyqTools"><label class="check"><input type="checkbox" onchange="sourceOnly=this.checked;renderIndex()" ${sourceOnly?'checked':''}>Only included in mocks or pilots · ${count}</label>
 ${btn('About this index','sourceHelp()','topicLink')}</div>
 <div id="lookupResults"></div></section>`;
 renderIndex()
}
function sourceHelp(){
 const review=db.index.filter(x=>x.note);
 openModal('About the PYQ index',`<p>Each subject has its own list. Search looks through question text, options, passages and topic labels in this section. Formulas stored as images are searchable by their topic or ID.</p>
 <p>Q is the number within a section. Position runs from 1 to 200 in the paper. Difficulty, time and topic labels are study estimates.</p>
 <p>English readings are provided for questions supplied in Hindi outside the Hindi section. Switch language to compare. Some spacing and mathematical notation have been restored for readability.</p>
 <p>The PDF mark is the option indicated in the supplied copy. It may differ from the final official key. ${paperLookup().worked.size} questions also link to existing practice explanations, including the two pilots. ${db.gk?'All 180 General Awareness questions now have GK notes. ':''}Checking an answer here leaves scores and history unchanged.</p>
 <h3>Questions excluded from the mock bank</h3>
 ${review.map(x=>'<p>'+btn('PDF '+x.file+' · '+esc(x.section)+' · Q'+x.num,"sourceCard('"+x.id+"')")+' '+esc(x.note)+'</p>').join('')}
 <details><summary>Reasoning · earlier archive comparison</summary>
 ${table(['Shift','PDF page','ID','Archive','PDF','Status'],db.index.filter(x=>x.comparison&&x.comparison!=='Same').map(x=>[x.shift,x.page,x.id,x.old||'—',x.key,esc(x.comparison)]))}</details>
 <p>Index exports include source references, metadata and marked options.</p>
 ${btn('Export full index · JSON',"download(db.index,'MockProMax-index')")}`)
}
function pyqIndexRow(r){
 const item=db.pyq[r.id],a=item.en||item.a,stem=a[0],hasImage=stem.includes('[[');
 const raw=paperText(stem),preview=hasImage&&raw.length<35?r.micro:raw;
 const g=db.gk&&db.gk.items[r.id];
 const flag=r.note||item.notice||g&&g.note?'Check source':g||paperLookup().worked.has(r.id)?'Explanation':'';
 return `<button class="pyqRow" onclick="sourceCard('${r.id}')">
 <span class="pyqNum"><b>Q${pad(r.num)}</b><small>${esc(r.shift)}</small></span>
 <span class="pyqDesc"><strong>${esc(r.topic)}</strong>
 ${hasImage?'<small class="pyqTag">Figure</small>':''}
 ${flag?'<small class="pyqTag">'+flag+'</small>':''}
 <span>${esc(preview.slice(0,150))}${preview.length>150?'…':''}</span></span>
 <span class="pyqMeta">${esc(r.level)} · ${r.seconds}s<small>PDF ${r.file} · p. ${r.page}</small></span>
 <span class="pyqView">View ${ic('arrow')}</span></button>`
}
function showPaperResults(page=0,scroll=false){
 const rows=paperResults(),n=rows.length;
 paperPage=Math.max(0,Math.min(page,Math.ceil(n/paperPageSize)-1));
 const from=paperPage*paperPageSize,to=Math.min(n,from+paperPageSize);
 const pages=()=>n<=paperPageSize?'':`<div class="pyqPager">
 ${btn('‹','showPaperResults(paperPage-1,true)','','aria-label="Previous page" '+(!from?'disabled':''))}
 <small>${from+1}–${to} of ${n}</small>
 ${btn('›','showPaperResults(paperPage+1,true)','','aria-label="Next page" '+(to===n?'disabled':''))}</div>`;
 const out=$('#lookupResults');
 out.innerHTML=`<div class="row between pyqSummary">
 <small role="status"><b>${n} ${n===1?'question':'questions'}</b> · Easy / Moderate / Hard &nbsp; ${spanMix(rows).join(' / ')}</small>
 ${pages()}</div>`+
 (n?rows.slice(from,to).map(pyqIndexRow).join('')+
 '<div class="row between pyqBottom">'+btn('Filtered CSV','indexCSV(true)','quiet')+pages()+'</div>':
 '<div class="pyqEmpty"><b>No questions match in this section.</b><p>Try another keyword, topic or shift.</p>'+btn('Clear filters','changeLens(1)')+'</div>');
 if(scroll)out.scrollIntoView({block:'start'})
}
function openPaperQuestion(id){
 const rows=paperResults(),index=rows.findIndex(x=>x.id===id);
 paperReader={rows:index<0?[sources[id]]:rows,index:Math.max(0,index),original:false,big:false,answers:new Map()};
 renderPaperQuestion()
}
function paperAnswer(){
 const {rows,index,answers}=paperReader,r=rows[index];
 if(!answers.has(r.id))answers.set(r.id,{choice:0,reveal:false});
 return answers.get(r.id)
}
function shiftPaper(step){
 const run=paperReader,to=run.index+step;
 if(to<0||to>=run.rows.length)return;
 run.index=to;
 if(Math.floor(to/paperPageSize)!==paperPage)showPaperResults(Math.floor(to/paperPageSize));
 renderPaperQuestion()
}
// Reflow soft line breaks from PDF extraction. Keep separate statements, lists and paragraph breaks.
function joinPaperLines(text){
 const lines=text.split('\n');
 let result=lines[0];
 for(let i=1;i<lines.length;i++){
  const prev=lines[i-1],line=lines[i];
  const list=/^(?:\(?[A-Ea-e1-9IVX]+[.)]|[A-E]\s*[–-]|(?:Statements?|Conclusions?|Assumptions?|Actions?|कथन|निष्कर्ष)\s*[:ः]|\d+\s+[–-])/.test(line);
  const hard=!line||!prev||list||/[।?!:."”]$/.test(prev)||/·/.test(prev+line);
  const sep=/^[,?.!।]/.test(line)||/[\w]-$/.test(prev)?'':hard?'\n':' ';
  result+=sep+line
 }
 return result
}
function paperHTML(text,label){
 // Escape every source character before expanding the two supported markup forms.
 return mathText(joinPaperLines(text)).replace(/\*\*([^*]+)\*\*/g,'<u>$1</u>').replace(/\[\[([0-9a-f]{14})\]\]/g,(_,id)=>{
  const [w,h,png]=db.figures[id],width=(w/14).toFixed(2);
  const block=w>=280||h>=96;
  return `<span class="pyqFig${block?' pyqBlock':''}${h<90?' pyqMath':''}"><img width="${w}" height="${h}" style="width:${width}em" alt="${esc(label)} · source figure" src="data:image/png;base64,${png}"></span>`
 })
}
function paperOptions(a,r,answer){
 return a.slice(1,5).map((option,i)=>{
  const selected=answer.choice===i+1,key=answer.reveal&&r.key===i+1;
  const cls=key?' marked':selected?(answer.reveal?' miss':' picked'):'';
  return `<button class="pyqChoice${cls}" onclick="choosePaper(${i+1})" aria-pressed="${selected}" ${answer.reveal?'disabled':''}><b>${'ABCD'[i]}</b>
  <span>${paperHTML(option,'Option '+'ABCD'[i])}${key?'<small>PDF mark</small>':selected&&answer.reveal?'<small>Your choice</small>':''}</span></button>`
 }).join('')
}
function paperFeedback(r,answer){
 if(!answer.reveal)return '';
 const q=paperLookup().worked.get(r.id),key='ABCD'[r.key-1];
 const label=!answer.choice?'':answer.choice===r.key?' · Matches your choice':' · You chose '+'ABCD'[answer.choice-1];
 return `<div class="pyqFeedback"><b>PDF mark · ${key} (option ${r.key})${label}</b>
 <small>From the supplied paper. The official final key may differ.</small></div>
 ${r.note?'<div class="checkNote">'+esc(r.note)+'</div>':''}
 ${db.gk&&db.gk.items[r.id]?GKDesk.explain(r.id,true):''}
 ${q?'<details class="pyqWorked"><summary>Practice explanation</summary>'+solutionBody(q)+
 '<details><summary>Compare the practice wording</summary>'+bodyQ(q)+q.o.map((s,i)=>'<p>'+'ABCD'[i]+'. '+mathText(s)+'</p>').join('')+'</details></details>':''}`
}
function paperActions(answer){
 return answer.reveal?btn('Try again','choosePaper(0,true)'):
  btn(answer.choice?'Check answer':'Show PDF mark','revealPaper()','solid')
}
function choosePaper(value,retry=false){
 const answer=paperAnswer();
 if(answer.reveal&&!retry)return;
 answer.choice=answer.choice===value?0:value;answer.reveal=false;
 refreshPaperAnswer();
 if(value)$('#pyqChoices').children[value-1].focus({preventScroll:true});
 else $('#pyqAction button').focus({preventScroll:true})
}
function revealPaper(){
 paperAnswer().reveal=true;
 refreshPaperAnswer();
 $('#pyqAction button').focus({preventScroll:true});
 $('#pyqFeedback').scrollIntoView({block:'nearest'})
}
function refreshPaperAnswer(){
 const run=paperReader,r=run.rows[run.index],item=db.pyq[r.id],a=!run.original&&item.en||item.a,answer=paperAnswer();
 $('#pyqChoices').innerHTML=paperOptions(a,r,answer);
 $('#pyqFeedback').innerHTML=paperFeedback(r,answer);
 $('#pyqAction').innerHTML=paperActions(answer)
}
function togglePaperSize(){
 paperReader.big=!paperReader.big;
 $('#pyqBody').classList.toggle('enlarged',paperReader.big);
 $('#pyqSize').setAttribute('aria-pressed',String(paperReader.big));
 $('#pyqSize').textContent=paperReader.big?'A−':'A+'
}
function renderPaperQuestion(){
 const run=paperReader,{rows,index,original,big}=run,r=rows[index],item=db.pyq[r.id];
 const a=!original&&item.en||item.a,answer=paperAnswer(),hindi=r.section===N[4]||item.en&&original;
 const heading=`<span class="pyqHeading">${esc(r.section)} · Q${r.num}<small>${esc(r.shift)} 2025 · PDF ${r.file} · Page ${r.page} · Position ${r.absolute}/200</small></span>`;
 const html=`<div class="pyqBar">
 <small>${esc(r.topic)} · ${{E:'Easy',M:'Moderate',H:'Hard'}[r.level]} · ~${r.seconds}s</small>
 <div>${item.en?btn(original?'English':'हिन्दी · Original','paperReader.original=!paperReader.original;renderPaperQuestion()','quiet'):''}
 ${btn(big?'A−':'A+','togglePaperSize()','quiet','id="pyqSize" aria-label="Enlarge question and figures" aria-pressed="'+big+'"')}</div></div>
 <div class="pyqBody${big?' enlarged':''}${db.gk&&db.gk.items[r.id]&&db.gk.items[r.id].note?' gkFlagged':''}" id="pyqBody" tabindex="0" lang="${hindi?'hi':'en'}">
 ${db.gk&&db.gk.items[r.id]&&db.gk.items[r.id].note?'<div class="gkCaution">Source caution · Read the explanation before learning the marked answer.</div>':''}
 ${item.notice?'<div class="checkNote">'+esc(item.notice)+'</div>':r.note?'<div class="checkNote">This question is excluded from scoring. Reveal the PDF mark to see why.</div>':''}
 ${a[5]?'<div class="pyqPassage">'+paperHTML(a[5],'Passage')+'</div>':''}
 <div class="pyqStem">${paperHTML(a[0],r.topic)}</div>
 <div id="pyqChoices">${paperOptions(a,r,answer)}</div>
 <div id="pyqFeedback" lang="en" aria-live="polite">${paperFeedback(r,answer)}</div>
 <details class="pyqSource" lang="en"><summary>Source & topic details</summary>
 <p>Question ID ${r.id}<br>${esc(r.chapter)} · ${esc(r.micro)} · ${esc(r.kind)}<br>Prerequisite · ${esc(r.pre)}
 ${r.method!==r.micro?'<br>First step · '+esc(r.method):''}</p>
 <small>Practice here is unscored. Choices clear when you close the reader.</small></details>
 </div>
 <div class="pyqFoot"><small>${index+1} / ${rows.length}</small>
 <span id="pyqAction">${paperActions(answer)}</span>
 ${btn('‹ Prev','shiftPaper(-1)','',index?'':'disabled')}
 ${btn('Next ›','shiftPaper(1)','',index+1<rows.length?'':'disabled')}</div>`;
 openModal(heading,html,'pyqReader');
 $('#pyqBody').focus({preventScroll:true})
}
document.addEventListener('keydown',e=>{
 if(!paperReader||!modal.open||!modal.classList.contains('pyqReader')||e.altKey||e.ctrlKey||e.metaKey||e.repeat||e.isComposing)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  if(e.target.closest&&e.target.closest('.pyqFig'))return;
  shiftPaper(e.key==='ArrowLeft'?-1:1)
 }else if(/^[1-4]$/.test(e.key))choosePaper(+e.key);
 else return;
 e.preventDefault()
});
