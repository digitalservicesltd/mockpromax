const assert=require('node:assert/strict'),fs=require('node:fs'),createEngine=require('./core.js');
const f=process.argv[2];
let db;
if(f){
 const html=fs.readFileSync(f,'utf8'), raw=html.split('id="pack" type="application/json">')[1].split('</script>')[0];
 const digest=require('node:crypto').createHash('sha256').update(raw).digest('hex');
 assert.ok(fs.readFileSync('desk.js','utf8').includes(digest));
 db=JSON.parse(raw);
 assert.equal(db.index.length,1800);assert.equal(new Set(db.index.map(x=>x.id)).size,1800);
 const sources=Object.fromEntries(db.index.map(q=>[q.id,q]));
 for(const paper of db.tests)for(const [j,section] of paper.entries()){
  assert.equal(section.length,j<9?20:10);
  assert.equal(new Set(section.map(q=>q.id)).size,section.length);
  for(const q of section){
   assert.equal(q.o.length,4);assert.equal(new Set(q.o.map(x=>x.trim().toLowerCase())).size,4);
   assert.ok(q.o[q.k]&&q.s&&q.e&&q.t&&q.m>0);
   assert.equal(/[\u0900-\u097f]/.test(q.s+q.o.join('')),j===4);
   if(q.source){assert.equal(sources[q.source].key,q.k+1);assert.equal(sources[q.source].section,db.subjects[j])}
   if(q.chart)assert.equal(q.chart.data.length,5);
  }
 }
}else{
 const tests=Array.from({length:45},(_,i)=>Array.from({length:11},(_,j)=>Array.from({length:j<9?20:10},(_,k)=>({id:i+'-'+j+'-'+k,k:k%4,m:20,hard:k<Math.floor(i%15/5)*(j<9?1:.5)}))));
 db={tests,subjects:Array.from({length:11},(_,i)=>'Subject '+i),pilots:[tests[0][0],tests[0][2]],version:'unit'};
}
const m=createEngine(db),papers=Object.values(m.catalog);
assert.equal(papers.length,212);
let slots=0;
for(const p of papers){
 if(p.level!==3)slots+=p.refs.length;
 assert.equal(new Set(p.refs.map(k=>m.keys[k].id)).size,p.refs.length);
 if(f&&p.level!==3&&p.refs.length>=20)assert.equal(p.refs.filter(k=>m.keys[k].hard).length,p.level*p.refs.length/20);
 const r=m.begin(p,120,true,false,1000);
 for(const [i,ref] of p.refs.entries()){
  assert.ok(m.go(r,i,1000+100*i,true));
  assert.ok(m.answer(r,m.keys[ref].k,1010+100*i));
 }
 m.charge(r,1000+100*p.refs.length);
 assert.equal(m.stats(m.detail(r)).net,p.refs.length);
 assert.equal(m.stats(m.detail(r)).time,p.refs.length*100);
 r.rows.forEach((x,i)=>x.a=(m.keys[r.refs[i]].k+1)%4);
 assert.equal(m.stats(m.detail(r)).net,-p.refs.length/4);
}
assert.equal(slots,9000);
const p=m.get('Full0'),r=m.begin(p,120,true,false,1000);
assert.equal(r.deadline,7201000);
assert.ok(!m.go(r,20,1001));assert.ok(!m.go(r,40,1001,true));
assert.ok(m.go(r,20,2000,true));assert.ok(!m.go(r,0,3000,true));
assert.ok(!m.answer(r,1,r.deadline));m.charge(r,r.deadline+1000);
assert.equal(m.stats(m.detail(r)).time,7200000);
const s=m.clean();r.end=r.deadline;s.history.push(r);s.pins.Full0=[r.refs[0]];s.seen.Full0=[r.refs[0]];
s.active.A1=m.begin(m.get('A1'),60,false,false,1000);
assert.ok(m.go(s.active.A1,80,2000));assert.ok(m.go(s.active.A1,2,3000));
m.validate(JSON.parse(JSON.stringify(s)));
const clone=JSON.parse(JSON.stringify(s));clone.history[0].refs[0]='bad';assert.throws(()=>m.validate(clone));
m.erase(s,'Full0',['time','changes','weak']);m.validate(s);
assert.equal(m.stats(m.detail(r)).time,null);assert.equal(s.history.length,1);
assert.ok(s.history[0].hideWeak&&s.active.A1&&s.pins.Full0&&s.seen.Full0);
m.erase(s,'Full0',['history','pins','seen']);assert.equal(s.history.length,0);assert.ok(s.active.A1);
m.erase(s,'*',['active']);assert.deepEqual(s.active,{});
for(let n=0;n<15;n++)for(let j=0;j<11;j++){
 const part=m.get((j<5?'A':'B')+n+'.'+j),full=m.get('Full'+n+'.'+j),ind=m.get('S'+j+'_'+n);
 assert.ok(part.refs.every(k=>m.keys[k].j===j));assert.equal(full.refs.length,ind.refs.length);
 assert.notDeepEqual(full.refs,ind.refs);assert.notDeepEqual(part.refs,ind.refs);
}
console.log('Passed 210 mocks, two pilots, 9,000 slots, extraction, score extremes, timers, locks, restore and scoped erasure.'+(f?' Private bank checked.':' Synthetic fixtures.'));
