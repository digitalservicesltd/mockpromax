// Structural regression checks for the private V2–V9 releases. No private fixtures are embedded.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const html=read(process.argv[2]||'dist/MockProMax.html');
const data=JSON.parse(html.split('id="pack" type="application/json">')[1].split('</script>')[0]);
const {index,tests,subjects}=data;
assert.equal(data.version,data.release>=5?'MP'+data.release:'MP2');
assert.equal(data.indexVersion,2);
assert.equal(index.length,1800);
assert.equal(tests.length,45);
assert.equal(new Set(index.map(r=>r.shift)).size,9);
assert.equal(new Set(index.map(r=>r.file)).size,9);
const ids=new Map(index.map(x=>[x.id,x]));
assert.equal(ids.size,1800);
for(const shift of new Set(index.map(r=>r.shift))){
 const refs=index.filter(r=>r.shift===shift);
 assert.deepEqual(refs.map(r=>r.absolute),Array.from({length:200},(_,i)=>i+1));
 assert.equal(new Set(refs.map(r=>r.file)).size,1);
 for(const [j,name] of subjects.entries()){
  const section=refs.filter(x=>x.section===name);
  assert.equal(section.length,j<9?20:10);
  section.forEach((x,i)=>{
   assert.equal(x.num,i+1);
   for(const v of ['topic','micro','pre','method','kind','chapter'])assert.ok(x[v].trim());
   assert.ok(['E','M','H'].includes(x.level)&&x.seconds>0);
   assert.ok(['Visual','PDF'].includes(x.match)&&x.key>=1&&x.key<=4&&x.page>0);
  });
 }
}
const helpers=vm.runInNewContext(read('insights.js')+'\n;({methods,csvText})',{});
const csv=helpers.csvText(index);
assert.equal(csv.split('\r\n').length,1801);
assert.ok(csv.startsWith('\uFEFF')&&!csv.includes('undefined'));
const seen=new Map(),reverse=new Map(),sourceIds=new Set();
const tally=(items,by)=>items.reduce((m,x)=>{const k=by(x);m[k]=(m[k]||0)+1;return m},{});
for(const [j,name] of subjects.entries()){
 const slots=tests.flatMap(p=>p[j]);
 const target=tally(index.filter(x=>x.section===name),x=>x.topic);
 for(const k in target)target[k]*=5;
 assert.deepEqual(tally(slots,x=>x.t),target);
 for(const q of slots){
  const sig=JSON.stringify([q.s,q.o[q.k],q.passage,q.chart,q.optionsMatter?[...q.o].sort():null]);
  if(seen.has(sig)){
   assert.equal(seen.get(sig),q.id);
   assert.ok(q.source||q.origin,'unexpected repeated generated item');
  }
  if(reverse.has(q.id))assert.equal(reverse.get(q.id),sig);
  reverse.set(q.id,sig);seen.set(sig,q.id);
  assert.ok(helpers.methods[q.check]);
  assert.ok(!/[\uE000-\uF8FF\uFFFD]/.test([q.s,q.e,q.passage,...q.o].join(' ')));
  if(q.source){
   const r=ids.get(q.source);
   assert.equal(r.section,name);
   assert.ok(!r.note);
   assert.equal(r.key,q.k+1);
   if(q.check==='Solved PYQ')assert.ok(r.worked);
   sourceIds.add(q.source)
  }
  if(q.o.every(s=>/^-?\d+(?:\/\d+)?$/.test(s))){
   const ratios=q.o.map(s=>{const [n,d='1']=s.split('/');assert.ok(+d);return BigInt(n)*q.o.reduce((m,y)=>m*BigInt(y.split('/')[1]||1),1n)/BigInt(d)});
   assert.equal(new Set(ratios).size,4)
  }
 }
}
for(const [i,p] of tests.entries()){
 assert.equal(new Set(p.flat().map(q=>q.id)).size,200);
 for(const j of [3,4]){
  assert.ok(p[j].slice(0,15).every(x=>!x.passage));
  const text=p[j][15].passage;
  assert.ok(text&&p[j].slice(15).every(x=>x.passage===text));
 }
 for(const j of [0,5])assert.equal(p.slice(j,j?11:5).flat().filter(q=>q.hard).length,Math.floor(i%15/5)*5);
}
const solved=index.filter(r=>r.worked);
assert.ok(solved.every(x=>sourceIds.has(x.id)));
assert.equal(new Set(solved.map(r=>r.shift)).size,9);
assert.equal(new Set(solved.map(r=>r.section)).size,5);
console.log('Quality checks passed',seen.size,'distinct items,',sourceIds.size,'source IDs,',solved.length,'worked mathematics PYQs',tally(tests.flat(2),q=>q.check));
if(data.release>=3){
 const engine=require('./core.js')(data);
 let referenced=0;
 for(const q of [...tests.flat(2),...data.pilots.flat()]){
  assert.ok(q.e.split('\n').filter(s=>s.trim()).length>=2);
  assert.ok(['E','M','H'].includes(q.difficulty));
  if(q.refs&&q.refs.length){
   referenced++;
   for(const key of q.refs)assert.equal(new URL(data.references[key]).protocol,'https:');
  }
 }
 assert.ok(referenced>0);
 for(let j=0;j<11;j++)for(let l=0;l<3;l++){
  const seen=[],used=new Set();
  for(let i=0;i<110;i++){
   const batch=engine.fresh(j,l,seen);
   if(!batch.length){assert.ok(i>0);break}
   assert.ok(batch.length<=10);
   const qs=batch.map(k=>engine.keys[k]),non=qs.filter(q=>!q.passage);
   assert.equal(new Set(non.map(q=>q.family)).size,non.length);
   if(non.length<qs.length){
    assert.equal(qs.length-non.length,5);
    assert.ok(qs.slice(-5).every(q=>q.passage===qs[qs.length-1].passage));
   }
   for(const ref of batch){
    const q=engine.keys[ref];
    assert.ok(!used.has(q.id));used.add(q.id);
    assert.equal(q.j,j);
    assert.equal(Math.floor((Number(ref.replace(/^(?:v(?:[56]|91)-)+/,'').split('-')[0])-30)/5),l);
    seen.push(ref);
   }
  }
 }
 console.log('Checked steps, difficulty tags, reference URLs and 33 unseen drill pools passed.');
}
if(data.release>=5){
 assert.equal(seen.size,9000);
 assert.equal(reverse.size,9000);
 const all=tests.flat(2);
 assert.equal(sourceIds.size,all.filter(q=>q.source).length);
 assert.equal(new Set(all.filter(q=>q.passage).map(q=>q.passage)).size,90);
 assert.equal(tests.filter(p=>p[3].slice(-5).every(q=>/blank/i.test(q.s))).length,5);
 for(const j of [0,2,5,6,7,8,9]){
  const topics=tests.flatMap(p=>p[j]).filter(q=>q.hard).map(q=>q.t);
  assert.ok(new Set(topics).size>=3);
 }
 assert.ok(Object.keys(data.archive).length>=349);
 for(const q of all)if(q.source)assert.equal(ids.get(q.source).topic,q.t);
}
if(data.release>=4){
 const engine=require('./core.js')(data),checks=vm.runInNewContext(read('validation.js')+'\n;auditDescriptions');
 const all=tests.flat(2).concat(data.pilots.flat());
 for(const q of all){
  assert.ok(checks[q.audit]);
  if(q.passage)assert.ok(q.evidence.length&&q.evidence.every(s=>s&&q.passage.includes(s)));
  if(q.prior){
   assert.ok(Object.keys(q.prior).every(k=>['s','o','e','family'].includes(k)));
   if(q.prior.o)assert.equal(q.prior.o.length,4);
  }
  if(q.check==='Order checked'){
   const labels=Object.fromEntries(q.s.split('\n').slice(1).map(x=>[x[0],x.slice(3)]));
   const solutions=q.o.filter(o=>o.split('').map(c=>labels[c]).join(' ')===q.e.split('\n').at(-1));
   assert.deepEqual(solutions,[q.o[q.k]]);
  }
 }
 for(let j=0;j<11;j++)for(let level=0;level<3;level++){
  const topics=new Set(tests.slice(30+5*level,35+5*level).flatMap(p=>p[j]).map(q=>q.t));
  for(const topic of topics){
   const refs=engine.fresh(j,level,[],topic);
   assert.ok(refs.length>0&&refs.length<=10);
   const again=engine.fresh(j,level,refs,topic);
   const taken=new Set(refs.map(ref=>engine.keys[ref].id));
   assert.ok(again.every(ref=>!taken.has(engine.keys[ref].id)));
   for(const ref of refs.concat(again)){
    const q=engine.keys[ref];
    assert.equal(q.j,j);assert.equal(q.t,topic);
   }
  }
 }
 for(let offset=0;offset<45;offset+=5)for(const j of [3,4]){
  const order=tests.slice(offset,offset+5).flatMap(p=>p[j]).filter(q=>q.check==='Order checked');
  assert.equal(new Set(order.map(q=>q.family)).size,order.length);
 }
 console.log('V'+data.release+' review methods, evidence, topic drills, paragraph order and story rotation passed.');
 if(process.argv[3]){
  const before=JSON.parse(read(process.argv[3]).split('id="pack" type="application/json">')[1].split('</script>')[0]);
  assert.equal(before.release,data.release-1);
  const prev=require('./core.js')(before);
  const state=prev.clean();
  let n=0;
  for(const paper of Object.values(prev.catalog)){
   const old=prev.begin(paper,120,false,false,100000);
   if(before.release===3)delete old.edition;
   for(const [i,ref]of paper.refs.entries()){
    const prior=prev.keys[ref],q=engine.item(old,i);
    assert.equal(q.id,prior.id);assert.equal(q.k,prior.k);
    assert.equal(q.s,prior.s);assert.deepEqual(q.o,prior.o);
    if(data.release>=6){
     assert.deepEqual(q.passage,prior.passage);
     assert.deepEqual(q.chart,prior.chart);
     assert.equal(q.e,prior.e);
    }
    old.rows[i].a=(i%5)-1;n++;
   }
   old.end=old.at;state.history.push(old);
   assert.deepEqual(engine.stats(engine.detail(old)),prev.stats(prev.detail(old)));
  }
  const restored=engine.validate(JSON.parse(JSON.stringify(state)));
  assert.equal(restored.version,data.version);
  if(data.release>=5){
   const oldSources=new Set(before.tests.flat(2).map(q=>q.source).filter(Boolean));
   assert.equal(sourceIds.size-oldSources.size,data.release===5?173:0);
   assert.equal(sourceIds.size,375);
   assert.equal(solved.length,106);
   for(const id of oldSources)assert.ok(sourceIds.has(id));
   for(const [n,p]of tests.entries())for(const [j,a]of p.entries()){
    const old=before.tests[n][j];
    assert.deepEqual(a.map(q=>q.t),old.map(q=>q.t));
    assert.equal(a.filter(q=>q.hard).length,old.filter(q=>q.hard).length);
   }
   if(data.release>=7){
    for(const k of ['index','tests','pilots','archive','archive6'])assert.deepEqual(data[k],before[k]);
    if(data.release>=8)assert.deepEqual(data.pyq,before.pyq);
    if(data.release===9)for(const k of ['items','units','topics'])assert.deepEqual(data.gk[k],before.gk[k]);
    const p=prev.get('Full0'),r=prev.begin(p,120,true,false,1000);
    state.active[r.paper]=r;
    state.seen[r.paper]=[r.refs[0]];state.pins[r.paper]=[r.refs[1]];
    const copy=engine.validate(JSON.parse(JSON.stringify(state)));
    for(const k of ['active','seen','pins'])assert.deepEqual(copy[k],state[k]);
    assert.equal(copy.version,data.version);
    assert.equal(engine.validate(copy).version,data.version);
    const invalid=JSON.parse(JSON.stringify(state));
    invalid.active[r.paper].edition=data.release;
    assert.throws(()=>engine.validate(invalid));
   }else{
   const prior=data.release===6?data.archive6:data.archive;
   assert.ok(Object.keys(prior).length);
   for(const [key,q]of Object.entries(prior)){
    const [paper,section,number]=key.replace(/^v5-/,'').split('-');
    assert.deepEqual(q,before.tests[paper][section][number]);
    assert.equal(engine.keys[key].archived,true);
    const revised=engine.keys['v'+data.release+'-'+key];
    if(data.release===6){
     assert.equal(revised.t,q.t);
     assert.equal(!!revised.hard,!!q.hard);
     assert.equal(revised.source,q.source);
     if(q.source){assert.equal(revised.k,q.k);assert.equal(revised.id,q.id);assert.ok(revised.typed)}
     else assert.notEqual(revised.id,q.id);
    }else assert.notEqual(revised.id,q.id);
   }
   const paper=Object.values(prev.catalog).find(p=>p.refs.some(ref=>prior[ref]));
   const r=prev.begin(paper,120,true,false,1000);
   state.active[r.paper]=r;
   const ref=r.refs.find(ref=>prior[ref]);
   state.pins[r.paper]=[ref];state.seen[r.paper]=[ref];
   const j=prev.keys[ref].j;
   const drill=prev.begin(prev.custom(j,[ref]),5,false,false,1001);
   state.active[drill.paper]=drill;
   const next=engine.validate(JSON.parse(JSON.stringify(state)));
   assert.deepEqual(next.active,state.active);
   assert.deepEqual(next.pins,state.pins);
   assert.deepEqual(next.seen,state.seen);
   assert.equal(engine.item(drill,0).id,prev.keys[ref].id);
   assert.equal(engine.validate(next).version,data.version);
   next.active[r.paper].edition=data.release;
   assert.throws(()=>engine.validate(next));
   }
  }
  assert.equal(n,9040);console.log('All 9,040 previous positions, option lists and mixed scores preserved.');
 }
}
