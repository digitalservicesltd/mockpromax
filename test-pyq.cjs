// Run with the owner's V7 or later bundle. Parse only the data block of the supplied HTML.
'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const read=file=>fs.readFileSync(file,'utf8');
const html=read(process.argv[2]||'dist/MockProMax.html');
const raw=html.split('<script id="pack" type="application/json">')[1].split('</script>')[0];
const db=JSON.parse(raw),engine=require('./core.js')(db);
assert.ok(db.pyq&&db.figures);
assert.equal(Object.keys(db.pyq).length,1800);
const seen=new Set(),passages=new Set();
let bilingual=0,reading=0;
const media=s=>s.match(/\[\[[0-9a-f]{14}\]\]/g)||[];
for(const r of db.index){
 const {a,en}=db.pyq[r.id],section=db.subjects.indexOf(r.section);
 assert.ok(/^\d+$/.test(r.id)&&r.key>=1&&r.key<=4);
 const passage=(section===3||section===4)&&r.num>=16;
 if(passage){passages.add(a[5]);reading++}
 if(en){
  bilingual++;
  assert.deepEqual(media(a.join(' ')),media(en.join(' ')));
  assert.ok(section!==4&&/[ऀ-ॿ]/.test(a.join(' ')))
 }
 assert.equal(/[ऀ-ॿ]/.test((en||a).join(' ')),section===4);
 for(const group of en?[a,en]:[a]){
  assert.equal(group.length,passage?6:5);
  assert.equal(new Set(group.slice(1,5)).size,4);
  for(const s of group){
   assert.ok(s.trim().length);
   assert.doesNotMatch(s,/[\ue000-\uf8ff\ufffd]|https?:\/\/|Question ID|Option ID|Chosen Option|Candidate Name|Roll No\./i);
   assert.equal((s.match(/\*\*/g)||[]).length%2,0);
   assert.equal(media(s).length,s.split('[[').length-1);
   for(const token of media(s))seen.add(token.slice(2,-2))
  }
 }
}
assert.equal(reading,90);assert.equal(passages.size,18);
assert.equal(seen.size,Object.keys(db.figures).length);
for(const id of seen){
 const [w,h,b64]=db.figures[id],png=Buffer.from(b64,'base64');
 assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 assert.ok(w>0&&h>0&&png.readUInt32BE(16)===w&&png.readUInt32BE(20)===h);
 assert.equal(createHash('sha256').update(png).digest('hex').slice(0,14),id)
}
// Use the same formatter, filter, and solution functions as the browser. No network or storage.
const sandbox={db,gk:engine.gk,Q:engine.keys,N:db.subjects,auditJ:0,document:{addEventListener(){}},URL};
const desk=read('desk.js');
const code=[desk.slice(desk.indexOf('const esc='),desk.indexOf('const levels=')),
 desk.slice(desk.indexOf('function bodyQ('),desk.indexOf('function palette(')),
 ...['insights.js','gk.js','pyq.js','session.js','validation.js','performance.js'].map(read)].join('\n');
const reader=vm.runInNewContext(code+`
;({
  choose(j,topic='',query='',only=false,shift='',level=''){
   auditJ=j;refTopic=topic;refQuery=query;sourceOnly=only;paperShift=shift;difficulty=level;
   return chosenRefs()
  },
  worked:sourceItems(),paperHTML,pyqIndexRow,paperOptions,paperFeedback
})`,sandbox);
let total=0;
for(const [j,subject]of db.subjects.entries()){
 const rows=reader.choose(j);
 assert.equal(rows.length,j<9?180:90);
 assert.ok(rows.every(r=>r.section===subject));
 const topics=new Set(rows.map(x=>x.topic));
 for(const t of topics)assert.equal(reader.choose(j,t).length,rows.filter(x=>x.topic===t).length);
 assert.equal(reader.choose(j,'','',true).length,rows.filter(x=>reader.worked.has(x.id)).length);
 for(const r of rows){
  assert.equal(reader.choose(j,'',r.id)[0].id,r.id);
  const entry=db.pyq[r.id],a=entry.en||entry.a;
  assert.ok(reader.pyqIndexRow(r).includes('sourceCard('));
  const question=reader.paperHTML(a[0],r.topic);
  const hidden=reader.paperOptions(a,r,{choice:0,reveal:false});
  assert.ok(question&&!question.includes('[[')&&!hidden.includes('[['));
  assert.equal((hidden.match(/class="pyqChoice"/g)||[]).length,4);
  assert.doesNotMatch(hidden,/PDF mark|class="pyqChoice (marked|miss)"| disabled>/);
  assert.equal(reader.paperFeedback(r,{choice:1,reveal:false}),'');
  const answer={choice:r.key,reveal:true};
  const marked=reader.paperOptions(a,r,answer),feedback=reader.paperFeedback(r,answer);
  assert.equal((marked.match(/class="pyqChoice marked"/g)||[]).length,1);
  assert.ok(marked.includes('class="pyqChoice marked" onclick="choosePaper('+r.key+')"'));
  assert.ok(feedback.includes('option '+r.key+')')&&!feedback.includes('undefined'));
  assert.equal(feedback.includes('class="pyqWorked"'),reader.worked.has(r.id));
  if(db.gk)assert.equal(feedback.includes('gkExplain'),j===1);
  if(reader.worked.has(r.id))assert.equal(reader.worked.get(r.id).k+1,r.key);
  total++
 }
}
assert.equal(total,1800);
assert.doesNotMatch(reader.paperHTML('<script>alert(1)</script>',''),/<script>/);
console.log('Passed',total,'PYQs,',reading,'passage items,',bilingual,'translations,',seen.size,'PNG assets and',reader.worked.size,'linked practice explanations.');
