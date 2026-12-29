// Structural regression checks for the private V2 release. No private fixtures are embedded.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const html=read(process.argv[2]||'dist/MockProMax.html');
const data=JSON.parse(html.split('id="pack" type="application/json">')[1].split('</script>')[0]);
const {index,tests,subjects}=data;
assert.equal(data.version,'MP2');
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
