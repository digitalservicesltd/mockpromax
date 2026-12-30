'use strict';
// Uses the private index only after boot(). No question text is sent anywhere.
let refTopic='',sourceOnly=false,lens=0, paperShift='', difficulty='', refQuery='', checkFilter='', distribution=0;
const methods={
 'Teaching review':'The teaching decision was checked against the classroom objective and alternatives.',
 'Fact review':'The answer and alternatives were checked against a reviewed fact list. Selected entries include reading links.',
 'Passage review':'Reviewed in context against the passage or the grammar of the completed sentence.',
 'Solved PYQ':'Worked through from the supplied mathematics question and compared with the marked option. Wording and notation may be clarified.',
 'Recalculated':'The displayed inputs were evaluated again with a separate calculation or pattern check.',
 'Enumerated':'The valid arrangements were enumerated to check that the answer is unique.',
 'Rule checked':'A mathematical, grammar or reasoning rule was applied. This is a rule-based review.',
 'Order checked':'The keyed order reconstructs the intended paragraph. Other readings are possible.',
 'Pair checked':'The answer follows the vocabulary list. A dictionary review is still useful.',
 'Spelling list':'One choice has the requested spelling status in the practice list.',
 'Study pairs':'Based on the practice fact list. Independent reference checking is pending.',
 'PDF mark':'The chosen option number matches the supplied paper. This is not a certified final key.',
 'Archive key':'The answer matches the supplied practice file after shuffling. Independent review is pending.'
};
const countText=n=>n.toLocaleString('en-IN');
const spanMix=a=>['E','M','H'].map(k=>a.filter(x=>x.level===k).length);
const mixBar=rows=>'<div class="mix">'+spanMix(rows).map((n,i)=>'<i title="'+['Easy','Moderate','Hard'][i]+' · '+n+'" style="width:'+100*n/rows.length+'%"></i>').join('')+'</div>';
const freq=(rows,fn)=>group(rows,fn).sort((a,b)=>b[1].length-a[1].length);
const allShifts=()=>[...new Set(db.index.map(x=>x.shift))];
const selectMenu=(title,options,active,fn)=>'<select aria-label="'+esc(title)+'" onchange="'+esc(fn)+'"><option value="">'+esc(title)+'</option>'+options.map(x=>'<option '+(active===x?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select>';
function changeLens(i){
 lens=i;refTopic='';sourceOnly=false;refQuery='';paperShift='';difficulty='';checkFilter='';audit()
}
function audit(){
 if(db.indexVersion!==2)return earlierAudit();
 const rows=db.index.filter(x=>x.section===N[auditJ]);
 const head='<div class="row between"><div class="row pills">'+tabs(['Weightage','PYQ index','Bank checks'],lens,i=>'changeLens('+i+')')+'</div>'+subjectPicker(auditJ,'auditJ=+this.value;changeLens(lens)')+'</div>';
 setPage('<div class="insights">'+head+'<div id="auditBody"></div></div>');
 if(!lens)weights(rows);
 else if(lens===1)showIndex();
 else checks()
}
function weights(rows){
 const runs=db.tests.filter((p,i)=>!distribution||Math.floor(i%15/5)===distribution-1);
 const library=runs.flatMap(p=>p[auditJ]),marks=spanMix(rows),shifts=allShifts();
 const groups=freq(rows,x=>x.topic);
 const topics=[...new Set(groups.map(([k])=>k).concat(library.map(q=>q.t)))];
 const tableRows=topics.map((key,i)=>{
  const list=rows.filter(x=>x.topic===key),actual=library.filter(q=>q.t===key).length;
  const counts=shifts.map(s=>list.filter(x=>x.shift===s).length);
  const gap=actual/runs.length-list.length/shifts.length;
  return [btn(esc(key),'inspectTopic('+i+')','topicLink'),list.length,(list.length/shifts.length).toFixed(2),Math.min(...counts)+' – '+Math.max(...counts),spanMix(list).join(' / '),(actual/runs.length).toFixed(2),Math.abs(gap)<.005?'<span class="good">0</span>':(gap>0?'+':'')+gap.toFixed(2)]
 });
 window.inspectTopic=i=>{lens=1;sourceOnly=false;refTopic=db.pyq?topics[i]:'';refQuery=db.pyq?'':topics[i];paperShift='';difficulty='';audit()};
 const micros=freq(rows,x=>x.micro);
 const summary=metrics([['Source shifts',shifts.length],['PYQs · '+N[auditJ],rows.length],['Micro-topics',micros.length],['Easy + moderate',marks[0]+marks[1]+' / '+rows.length]]);
 const main='<div class="row between"><div><h2>'+esc(N[auditJ])+' · topic mix</h2><small>Average questions per shift and per practice set</small></div><select aria-label="Mock difficulty" onchange="distribution=+this.value;audit()">'+['All levels','Normal','+5%','+10%'].map((x,i)=>'<option value="'+i+'" '+(distribution===i?'selected':'')+'>'+x+'</option>').join('')+'</select></div>';
 $('#auditBody').innerHTML=summary+
 '<section class="panel"><div class="mixHead">'+main+'</div>'+
 table(['Topic · open references','PYQs','Mean','Range','E / M / H','Mock mean','Gap'],tableRows)+
 '<p>Based on nine November 2025 shifts and '+runs.length+' practice sets for this section. Gap is the difference in average question counts. Individual papers vary. Difficulty and time are study estimates.</p></section>'+
 box('Across the nine shifts','<p>Each column is one shift. Darker cells indicate more questions on the same micro-topic.</p><div class="matrix">'+table(['Micro-topic',...shifts,'Total'],micros.map(([k,list])=>[esc(k),...shifts.map(s=>{const n=list.filter(r=>r.shift===s).length;return '<span class="tile n'+Math.min(3,n)+'">'+(n||'·')+'</span>'}),list.length]))+'</div>')+
 box('Part B · Mathematics · 90 questions','<div class="row keyMix"><span>Easy</span><span>Moderate</span><span>Hard</span></div>'+table(['Block','Difficulty mix','E / M / H','E + M per shift','Main topic'],N.slice(5,10).map((s,i)=>{
  const list=db.index.filter(x=>x.section===s),m=spanMix(list);
  return [btn(s,'auditJ='+(i+5)+';changeLens(0);window.scrollTo(0,0)','topicLink'),mixBar(list),m.join(' / '),((m[0]+m[1])/9).toFixed(1),esc(freq(list,x=>x.topic)[0][0])]
 }))+'<p>Start with the easy and moderate questions when time is tight. The mix does not predict your score.</p>')
}
function sourceItems(){
 return new Map(Object.values(Q).filter(q=>q.source&&!q.archived).map(q=>[q.source,q]))
}
function showIndex(){
 if(db.pyq)return showPaperIndex();
 const sourceItemsCached=sourceItems();
 $('#auditBody').innerHTML='<section class="panel"><div class="row between"><h2>Source index · '+esc(N[auditJ])+'</h2>'+btn(ic('down')+' All 1,800 · CSV','indexCSV(false)')+'</div>'+
 '<div class="row tools"><input type="search" class="grow" id="qLookup" placeholder="Search topic, keyword or question ID" aria-label="Find source questions" value="'+esc(refQuery)+'" oninput="refQuery=this.value;renderIndex()">'+selectMenu('All shifts',allShifts(),paperShift,'paperShift=this.value;renderIndex()')+selectMenu('All levels',['E','M','H'],difficulty,'difficulty=this.value;renderIndex()')+btn('Clear','changeLens(1)','quiet')+'</div><label class="check"><input type="checkbox" onchange="sourceOnly=this.checked;renderIndex()" '+(sourceOnly?'checked':'')+'>Only PYQs included in practice · '+db.index.filter(x=>x.section===N[auditJ]&&sourceItemsCached.has(x.id)).length+'</label><div id="lookupResults"></div></section>'+
 box('Source notes','<p>All 1,800 questions have source references. The practice subset includes a readable question and solution. The checkbox also includes questions from the two pilots. Open the indicated page of your own PDF to read a full question. Q refers to its local number. Position counts from 1 to 200. The displayed key is the marked option in that PDF.</p><p>Topic, micro-topic, prerequisite, difficulty and seconds are study estimates. Check the original when wording or a formula is unclear.</p>'+
 '<details><summary>Questions excluded from scoring</summary>'+db.index.filter(x=>x.note).map(x=>'<p>'+btn('PDF '+x.file+' · '+x.section+' · Q'+x.num,"sourceCard('"+x.id+"')",'topicLink')+' '+esc(x.note)+'</p>').join('')+'</details>'+
 '<details><summary>Reasoning · earlier archive comparison</summary>'+table(['Shift','PDF page','ID','Archive','PDF','Status'],db.index.filter(x=>x.comparison&&x.comparison!=='Same').map(x=>[x.shift,x.page,x.id,x.old||'—',x.key,esc(x.comparison)]))+'</details>')+
 '<div class="row">'+btn('Export full index · JSON',"download(db.index,'MockProMax-index')")+'</div>';
 renderIndex()
}
function chosenRefs(){
 if(db.pyq)return paperResults();
 const term=refQuery.trim().toLowerCase(),available=sourceOnly?sourceItems():null;
 return db.index.filter(x=>x.section===N[auditJ]&&(!available||available.has(x.id))&&(!difficulty||x.level===difficulty)&&(!paperShift||x.shift===paperShift)&&[x.topic,x.id,x.chapter,x.micro,x.method,x.kind,x.pre].some(v=>String(v).toLowerCase().includes(term)))
}
function renderIndex(){
 if(db.pyq)return showPaperResults();
 const a=chosenRefs();
 $('#lookupResults').innerHTML='<div class="row between"><small>'+a.length+' references · estimated E / M / H &nbsp; '+spanMix(a).join(' / ')+'</small>'+btn('Filtered CSV','indexCSV(true)','quiet',a.length?'':'disabled')+'</div>'+
 (a.length?'<div class="matrix">'+table(['Shift','PDF · page','Q','Micro-topic','Type','Level','Time','Details'],a.map(x=>[x.shift,x.file+' · '+x.page,x.num,esc(x.micro),x.kind,x.level,x.seconds+'s',btn('View',"sourceCard('"+x.id+"')",'topicLink')]))+'</div>':'<p>No matching references. Try a shorter search or clear the filters.</p>')
}
function sourceCard(id){
 if(db.pyq)return openPaperQuestion(id);
 const r=sources[id], q=sourceItems().get(id);
 openModal(esc(r.section)+' · Q'+r.num,'<p>'+r.shift+' 2025 · PDF '+r.file+' · page '+r.page+' · position '+r.absolute+'/200</p><div class="banner"><b>'+esc(r.chapter)+'</b><br>'+esc(r.micro)+'</div>'+
 '<p>Topic · '+esc(r.topic)+'<br>Prerequisite · '+esc(r.pre)+(r.method!==r.micro?'<br>First step · '+esc(r.method):'')+'</p><p>'+r.kind+' · '+r.level+' · estimated '+r.seconds+' seconds</p><small>Question ID '+r.id+'</small>'+
 (r.note?'<div class="checkNote">'+esc(r.note)+'</div>':'')+
 (q?'<hr>'+bodyQ(q)+q.o.map((v,i)=>'<p>'+('ABCD'[i])+'. '+esc(v)+'</p>').join(''):'')+
 '<details><summary>Show PDF mark'+(q?' and solution':'')+'</summary>Option '+r.key+' · '+(r.match==='Visual'?'visually checked':'matched to PDF')+(q?solutionBody(q)+'<p>'+esc(methods[q.check])+'</p>':'')+'</details>')
}
function csvText(rows){
 const fields=['shift','file','page','section','num','absolute','id','chapter','topic','micro','pre','method','kind','level','seconds','key','match','note'];
 const encode=x=>'"'+String(x).replace(/"/g,'""').replace(/^[=+@-]/,"'$&")+'"';
 return '\uFEFF'+[['Shift (2025)','PDF','Page','Section','Q','Position','Question ID','Chapter','Topic','Micro-topic','Prerequisite','Concept or method','Type','Estimated level','Estimated seconds','PDF option','Check','Review note'],...rows.map(r=>fields.map(k=>r[k]==null?'':r[k]))].map(row=>row.map(encode).join(',')).join('\r\n')
}
function indexCSV(current){
 const rows=current?chosenRefs():db.index;if(!rows.length)return;
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([csvText(rows)],{type:'text/csv;charset=UTF-8'}));
 a.download='MockProMax-'+(current?N[auditJ]:'All')+'-'+rows.length+'.csv';
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function checks(){
 const all=db.tests.flat(2),arr=db.tests.flatMap(p=>p[auditJ]),unique=qs=>new Set(qs.map(x=>x.id)).size;
 $('#auditBody').innerHTML=metrics([['All mock slots',countText(all.length)],['Distinct items',countText(unique(all))],['Repeat slots',countText(all.length-unique(all))],['Distinct PYQs',unique(all.filter(x=>x.source))]])+
 coveragePanel(all,arr)+box('Initial checks','<p>Counts include the 210 mocks. The two additional pilots are excluded. Select a method to see where it occurs in '+esc(N[auditJ])+'.</p>'+
 table(['Method','All slots',esc(N[auditJ]),'Distinct in section'],freq(all,q=>q.check).map(([k,a])=>{
  const list=arr.filter(q=>q.check===k);
  return [list.length?btn(esc(k),"checkFilter='"+k+"';checks();document.getElementById('checkList').scrollIntoView()",'topicLink'):esc(k),countText(a.length),list.length,unique(list)]
 }))+'<p>Numbers recalculated from the question and constraints checked by enumeration are listed separately from source keys and rule checks. Review labels describe the check performed. A marked PDF choice can differ from the final official key.</p>')+
 box('Find questions · '+esc(N[auditJ]),'<div class="row tools">'+selectMenu('All methods',freq(arr,q=>q.check).map(([k])=>k),checkFilter,'checkFilter=this.value;checks()')+'<small>Answers stay hidden until you submit a test.</small></div><div id="checkList"></div>')+
 box('Repeat counting','<p>Identity uses the prompt, answer, passage and chart. Spelling and odd-group tasks also use the option set. Changing only the option order counts as a repeat. The same method can appear with different numbers or wording.</p><p>Each practice set has distinct questions. '+(db.release>=5?'The 210 scored sets have no repeated item IDs. A shared passage has five questions in one set.':'Some PYQs and archive passages return in other sets.')+' The +5% and +10% labels indicate the share of stretch questions. Actual difficulty can vary. D5 and Teaching share their allocation.</p>');
 const list=[];
 db.tests.forEach((p,n)=>p[auditJ].forEach((q,i)=>{
  if(checkFilter&&q.check!==checkFilter)return;
  const id=n<15?(auditJ<5?'A':'B')+n:n<30?'Full'+(n-15):'S'+auditJ+'_'+(n-30);
  list.push([name(engine.get(id)),i+1,esc(q.t),q.check,q.audit||'—',q.source||'—'])
 }));
 $('#checkList').innerHTML=(checkFilter?'<p>'+esc(methods[checkFilter])+'</p>':'')+'<div class="matrix">'+table(['Set','Section Q','Topic','Initial','Review','Source ID'],list)+'</div>'
}
