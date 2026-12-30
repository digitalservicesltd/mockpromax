'use strict';
// Progress covers each fixed paper once. Extracts, drills and retakes have their own records.
const formats=[/^A\d+$/,/^B\d+$/,/^Full\d+$/,/^S\d+_\d+$/,/^P[01]$/];
function progressSwitch(done){
 const ids=[...done];
 return '<div class="formats" role="group" aria-label="Mock types">'+sections.map((label,i)=>{
  const n=ids.filter(key=>formats[i].test(key)).length,total=[15,15,15,165,2][i];
  return btn(`<b>${label}</b><small>${n} / ${total}</small><i><span style="width:${100*n/total}%"></span></i>`,
   'changeType('+i+')',i===mockType?'selected':'','aria-pressed="'+(i===mockType)+'" aria-label="'+label+', '+n+' of '+total+' submitted"')
 }).join('')+'</div>'
}
function libraryHero(done){
 const first=Array.from({length:15},(_,i)=>'Full'+i).find(id=>!done.has(id)&&!state.active[id]);
 const lead=first?engine.get(first):null;
 const action=lead?btn('Full mock '+pad(lead.number)+ic('arrow'),"setup('"+first+"')",'lime')+'<span>'+levels[lead.level]+' level</span>':
  btn('Full papers '+ic('arrow'),'changeType(2)','lime');
 return `<div class="hero deskHero"><canvas aria-hidden="true"></canvas><div>
 <div class="eyebrow">DSSSB &nbsp; / &nbsp; 55/25</div><h1>TGT Mathematics</h1>
 <p>200 questions &nbsp; · &nbsp; 120 minutes &nbsp; · &nbsp; +1 / −0.25</p><div class="row">${action}</div></div></div>`
}
function paperRow(id,seen){
 const p=engine.get(id),r=state.active[id],past=state.history.find(x=>x.paper===id),count=p.refs.length;
 const latest=past?btn('Review · '+engine.stats(engine.detail(past)).net+' / '+count,
  'review(state.history['+state.history.indexOf(past)+'])','lastScore','title="Open last attempt"'):'';
 const seenCount=p.refs.filter(x=>seen.has(Q[x].id)).length;
 const status=r?'In progress':past?'Submitted':'Not started';
 return `<div class="paperRow"><div class="fileicon">${ic(r?'time':past?'check':'audit')}</div>
 <div class="grow"><b>${esc(p.label)}${p.level<3?' · Mock '+pad(p.number):''}</b>
 <small>${count} questions &nbsp;·&nbsp; ${count*.6} min${seenCount?' &nbsp;·&nbsp; '+seenCount+' seen':''}</small></div>
 ${latest||'<div class="record">'+status+'</div>'}
 ${btn(ic('reset'),"resetFor('"+id+"')",'icon','title="Reset selected data" aria-label="Reset selected data for '+esc(name(p))+'"')}
 ${btn(r?'Resume':past?'Retake':'Start '+ic('arrow'),(r?'resume':'setup')+"('"+id+"')",'open','aria-label="'+(r?'Resume ':past?'Retake ':'Start ')+esc(name(p))+'"')}</div>`
}
function library(){
 const done=new Set(state.history.map(r=>r.paper)),seen=seenSet();
 const list=mockType===4?['P0','P1']:Array.from({length:5},(_,i)=>['A','B','Full','S'+sub+'_'][mockType]+(5*level+i));
 const title=['Part A · General','Part B · Mathematics & teaching','Full exam','Independent section','Previous year pilots'][mockType];
 const info=['5 sections of 20 questions','D1–D4 · 20 each, D5 · 10, Teaching · 10','Part A + Part B · 11 sections','Separate questions for each sectional mock','Two pilot sets from the supplied papers'][mockType];
 setPage(resumes()+libraryHero(done)+progressSwitch(done)+
 `<div id="sets"><div class="row between choose">
 <div>${mockType===3?subjectPicker(sub,'sub=+this.value;library()'):'<h2>'+title+'</h2>'}<small>${info}</small></div>
 ${mockType!==4?'<div class="row pills">'+tabs(levels.slice(0,3),level,i=>'level='+i+';library()')+'</div>':''}</div>
 ${freshBanner()}<div class="list">${list.map(id=>paperRow(id,seen)).join('')}</div></div>
 <div class="row between libraryFoot"><small>${mockType<3?'Select Start to practise the whole paper or just one section.':'Counts show distinct submitted mocks.'}</small>${targetLabel()}</div>`);
 art();refreshResumes()
}
function refreshResumes(){
 const now=Date.now();
 document.querySelectorAll('[data-deadline]').forEach(el=>{el.textContent=countdown(+el.dataset.deadline-now)+' left'})
}
function changeType(i){mockType=i;library()}
function setup(id,config){
 const p=engine.get(id),parent=engine.get(id.split('.')[0]),many=p.sections.length>1,size=p.refs.length;
 const data=config||{focus:false,locked:true,trial:false,durations:{}},seen=seenSet();
 const overlap=p.refs.filter(x=>seen.has(Q[x].id)).length;
 const options=[[parent.id,'Whole paper'],...parent.sections.map(s=>[parent.id+'.'+s.j,N[s.j]+' only'])];
 const scopeSelect=parent.sections.length>1?`<label>Practice scope<select id="practiceScope">${options.map(([key,label])=>'<option value="'+key+'" '+(key===id?'selected':'')+'>'+esc(label)+'</option>').join('')}</select></label>`:'';
 const stats=[[size,'Questions'],[overlap,'Seen'],[p.refs.filter(x=>Q[x].source).length,'PYQs'],[p.refs.filter(x=>Q[x].hard).length,'Stretch']];
 const saved=state.active[id],minutes=data.durations[id]||Math.ceil(size*.6);
 openModal(esc(name(p)),`<div class="setupStats">${stats.map(([n,label])=>'<div><b>'+n+'</b><small>'+label+'</small></div>').join('')}</div>
 <div class="setupFields">${scopeSelect}<label>Minutes<input type="number" id="minutes" min="1" max="240" value="${esc(minutes)}" step="1"></label></div>
 ${many?'<p class="sectionOrder">'+p.sections.map(s=>esc(N[s.j])).join(' → ')+'</p>':''}
 <div class="runOptions">
 ${many?'<label class="check"><input id="lock" type="checkbox" '+(data.locked?'checked':'')+'> Lock each section before moving ahead</label>':''}
 <label class="check"><input id="minimalTimer" type="checkbox" ${data.focus?'checked':''}> Exam focus · show only the main countdown</label>
 <label class="check"><input id="trial" type="checkbox" ${data.trial?'checked':''}> Trial · keep no attempt or seen record</label></div>
 <p class="note" id="paceInfo"></p>
 <p class="note">+1 correct · −0.25 incorrect · 0 skipped. Marked answers count. The clock keeps running when you leave.</p>
 <div class="row between">${btn('Reset options',"resetFor('"+id+"')","quiet")}
 ${btn('',"begin('"+id+"')",'solid','id="beginAction"')}</div>`);
 const refresh=()=>{
  const minutes=$('#minutes').valueAsNumber,trial=$('#trial').checked;
  const note=saved&&!trial?'A saved attempt is open. Resume with its original timer and settings.':
   !Number.isInteger(minutes)||minutes<1||minutes>240?'Enter 1 to 240 whole minutes.':
   (minutes*60/size).toFixed(1)+' s per question on average · '+(trial?'No records kept':'Autosave on this device');
  $('#paceInfo').textContent=note;
  $('#beginAction').innerHTML=(trial?'Begin trial':saved?'Resume saved':'Begin mock')+ic('arrow')
 };
 $('#minutes').addEventListener('input',refresh);$('#trial').onchange=refresh;refresh();
 if($('#practiceScope'))$('#practiceScope').onchange=e=>{
  data.focus=$('#minimalTimer').checked;data.trial=$('#trial').checked;
  data.durations[id]=$('#minutes').value;
  if(many)data.locked=$('#lock').checked;
  setup(e.target.value,data);$('#practiceScope').focus()
 }
}
