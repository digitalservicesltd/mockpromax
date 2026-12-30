'use strict';
// All checks are precomputed. Opening a review never runs a remote service.
const auditDescriptions={
 'Re-solved':'A separate calculation or mathematical rule was applied to the displayed values, then compared with the choices.',
 'Logic audit':'The result was checked from the stated constraints, order, language or intended sequence rule. A finite series may admit other continuations.',
 'Source review':'The printed choice was compared with a separate reading or solution. A marked choice is not a certified final answer key.',
 'Passage review':'The choice and supporting lines were reviewed in context. A title or inference can require judgement.',
 'Fact comparison':'The supplied alternatives were compared against a reviewed list of facts and teaching objectives. Links cover selected concepts.',
 'Pair checked':'The word or expression was matched against a reviewed vocabulary list in the requested order.',
 'Rule checked':'The grammar and answer position were checked using sentence patterns.',
 'Spelling list':'The four choices were checked for a single answer with the requested spelling status.',
 'Order checked':'Time order, pronouns and references between sentences were used to reconstruct the sequence.'
};
function auditDetail(q){
 if(!q.audit)return '';
 const hi=q.j===4;
 const caption=hi?'उत्तर पर टिप्पणी':'Answer note';
 const flag=q.advice?'<div class="keyContext"><b>'+caption+'</b><p>'+esc(q.advice)+'</p></div>':'';
 const evidence=q.evidence?'<div class="proofText"><b>'+(hi?'गद्यांश से संकेत':'Passage evidence')+'</b>'+q.evidence.map(line=>'<p>'+esc(line)+'</p>').join('')+'</div>':'';
 const legacy=q.archived?'<p class="checkNote">Original question preserved for this attempt. A new attempt on this paper uses the current bank.</p>':q.earlier?'<p class="checkNote">Earlier wording shown for this saved attempt. The explanation reflects the revised edition.</p>':'';
 return legacy+evidence+flag+'<div class="checkNote"><b>'+esc(q.audit)+'</b> · '+esc(auditDescriptions[q.audit])+'</div>'
}
function coveragePanel(all,arr){
 if(!db.release||db.release<4)return '';
 const n=arr.length,forSection=sel=>arr.filter(sel).length;
 const rows=freq(arr,q=>q.audit);
 const fields=[['Checked slots',forSection(q=>!!q.audit)+' / '+n],['Distinct items',new Set(arr.map(q=>q.id)).size],['With references',forSection(q=>q.refs&&q.refs.length)],['With answer notes',forSection(q=>q.advice)]];
 return box('Answer review · '+esc(N[auditJ]),
 '<div class="auditCounts">'+fields.map(([l,v])=>'<div><small>'+l+'</small><strong>'+v+'</strong></div>').join('')+'</div>'+
 '<p>These are checks on practice items. Repeated questions count once per appearance. The two pilot tests are separate. The review combines calculations, rules and reading in context. It does not certify the answers or measure exam difficulty.</p>'+
 '<details><summary>Review methods in this section</summary>'+table(['Method','Slots','What was checked'],rows.map(([k,r])=>[esc(k),r.length,esc(auditDescriptions[k])]))+'</details>'+
 '<div class="row reviewTools">'+btn('Review CSV','exportAudit()')+'<small>All 210 mocks · no answers or personal records</small></div>')
}
function exportAudit(){
 const rows=[['Test','Section','Section Q','Bank ID','Topic','Check','Has passage evidence','Has note','Reference count','Source ID','Repeated appearance']];
 const seen=new Set();
 for(const p of Object.values(engine.catalog)){
  if(!/^(?:(?:A|B|Full)\d+|S\d+_\d+)$/.test(p.id))continue;
  for(const s of p.sections)for(let i=s.start;i<s.end;i++){
   const q=Q[p.refs[i]];
   rows.push([p.id,N[q.j],i-s.start+1,q.id,q.t,q.audit,q.evidence?'Yes':'No',q.advice?'Yes':'No',(q.refs||[]).length,q.source||'',seen.has(q.id)?'Yes':'No']);seen.add(q.id)
  }
 }
 const cell=v=>'"'+String(v).replace(/^\s*[=+\-@]/,"'$&").replace(/"/g,'""')+'"';
 const a=document.createElement('a');a.download='MockProMax-checks.csv';
 a.href=URL.createObjectURL(new Blob(['\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=UTF-8'}));
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function newTopicSets(a){
 const q=a[0].q,excluded=Object.values(state.seen).flat().concat(a.map(x=>x.ref));
 return [0,1,2].map(level=>engine.fresh(q.j,level,excluded,q.t))
}
function offerTopic(i){
 const {a}=reviewBuckets[i],q=a[0].q,id='W'+q.j;
 if(state.active[id])return openModal('Practice in progress','<p>Finish the current practice set in this section first.</p>'+btn('Resume',"resume('"+id+"')",'blue'));
 const sets=newTopicSets(a);
 openModal('Practise unseen questions','<p>'+esc(N[q.j])+' · '+esc(q.t)+'</p><p>Choose a level to practise fresh examples from the sectional mocks. A shared passage stays together. Only one item from each other pattern is used.</p><div class="row">'+sets.map((refs,n)=>btn(levels[n]+' · '+refs.length,'startTopic('+i+','+n+')','solid',refs.length?'':'disabled')).join('')+'</div>')
}
function startTopic(i,n){
 const a=reviewBuckets[i].a,j=a[0].q.j,refs=newTopicSets(a)[n];
 if(!refs.length||state.active['W'+j])return offerTopic(i);
 const p=engine.custom(j,refs);
 p.freshLevel=n;p.topicDrill=true;p.label=N[j]+' · '+a[0].q.t+' · '+levels[n];setup(p.id)
}
function drillAction(a,i){
 if(!(db.release>=4)||!newTopicSets(a).some(x=>x.length))return '';
 return btn('New questions','offerTopic('+i+')','topicLink')
}
