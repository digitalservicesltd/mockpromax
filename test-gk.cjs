// node test-gk.cjs path/to/private-file.html
'use strict';
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(process.argv[2]||'dist/MockProMax.html','utf8');
const db=JSON.parse(html.split('<script id="pack" type="application/json">')[1].split('</script>')[0]);
const engine=require('./core.js')(db),desk=engine.gk;
const {groups,units,cards,all,ids,extra,shifts}=desk;
const copy=o=>JSON.parse(JSON.stringify(o));
assert.ok(['MP8','MP9'].includes(db.version));
const total=db.revision?2022:db.gk.guide?1471:215;
assert.equal(ids.length,180);
assert.equal(units.length,35);
assert.equal(extra.length,35);
assert.equal(new Set(all).size,total);
assert.equal(shifts.length,9);
assert.deepEqual(groups.map(t=>t.ids.length),[28,28,30,27,18,25,24]);
for(const [i,group]of groups.entries()){
 assert.equal(units.filter(u=>u.topic===i).length,5);
}
for(const shift of shifts)assert.equal(ids.filter(k=>cards[k].r.shift===shift).length,20);
assert.equal(new Set(all.map(k=>cards[k].why)).size,total);
assert.equal(new Set(all.map(k=>cards[k].s)).size,total);
for(const k of all){
 const q=cards[k],u=units[q.unit];
 assert.ok(q.why.length>30&&u.text.length>65);
 assert.ok(Number.isInteger(q.key)&&q.key>=0&&q.key<4);
 assert.equal(q.o.length,4);
 assert.ok([q.s,...q.o].every(s=>s.trim()&&!/\[\[|[ऀ-ॿ]/.test(s)));
 if(q.r){
  assert.ok(q.cue.trim()&&u.ids.includes(k));
  assert.equal(q.r.topic,groups[q.topic].title);
  assert.equal(q.key+1,q.r.key)
 }else if(q.fromPYQ){
  assert.ok(cards[q.fromPYQ].note&&q.s!==cards[q.fromPYQ].s);
  assert.equal(k,'R'+q.fromPYQ);
 }else if(!q.kind)assert.equal(k,u.bonus);
 for(const url of q.links||[])assert.equal(new URL(url).protocol,'https:')
}
const profile=engine.clean(),g=profile.gk;
const warnings=desk.subset(g,'caution');
assert.equal(warnings.length,16);
// A mock referencing one flagged source already uses a clarified stem.
for(const q of Object.values(engine.keys))if(warnings.includes(q.source)){
 assert.notEqual(q.s,cards[q.source].s);
}
const now=new Date(2026,11,20,12).getTime();
const key=desk.daily(g,now)[0],a=cards[key].key;
assert.equal(desk.daily(g,now).length,10);
desk.record(g,key,(a+1)%4,1250,now);
assert.deepEqual(desk.subset(g,'wrong'),[key]);
assert.equal(desk.daily(g,now)[0],key);
desk.record(g,key,-1,1,now);
assert.deepEqual(desk.subset(g,'skipped'),[key]);
desk.record(g,warnings[0],0,77,now);
assert.equal(g.log[warnings[0]].n,0);
let day=now;
for(const days of [1,3,7,14,14]){
 desk.record(g,key,a,1000,day);
 const next=new Date(day);
 next.setHours(0,0,0,0);next.setDate(next.getDate()+days);
 assert.equal(g.log[key].due,next.getTime());
 desk.record(g,key,a,56,day+1);
 assert.equal(g.log[key].due,next.getTime());
 day=next.getTime();
 assert.deepEqual(desk.subset(g,'due',all,day-1),[]);
 assert.deepEqual(desk.subset(g,'due',all,day),[key])
}
g.notes[key]='My recall hint';g.stars[key]=true;
assert.deepEqual(desk.subset(g,'notes'),[key]);
assert.deepEqual(desk.subset(g,'saved'),[key]);
const t=desk.start(g,now,()=>0.25);
assert.equal(new Set(t.keys).size,20);
assert.equal(t,desk.start(g));
assert.deepEqual(groups.map((_,i)=>t.keys.filter(k=>cards[k].topic===i).length),[3,3,3,3,2,3,3]);
t.keys.forEach((k,i)=>{
 assert.ok(!cards[k].note&&cards[k].r);
 t.ms[i]=1000+i;
 if(i<17)t.picks[i]=(cards[k].key+(i<13?0:1))%4
});
t.pos=13;
assert.deepEqual(engine.validate(copy(profile)),profile);
assert.deepEqual(desk.finish(g,now+20190),{right:13,wrong:4,skipped:3,net:12,ms:20190});
assert.equal(desk.finish(g),undefined);
assert.equal(profile.history.length,0);
assert.equal(g.tests.length,1);
const next=desk.start(g,now+22000);
assert.ok(next.keys.every(k=>!t.keys.includes(k)));
assert.deepEqual(engine.validate(copy(profile)),profile);
for(const breakIt of [
 x=>x.run.keys[0]=warnings[0],x=>x.tests[0].picks[3]=4,x=>x.tests[0].ms[5]=-1,
 x=>x.run.keys[0]=x.run.keys[1],x=>x.notes[key]='a'.repeat(501),x=>x.log[key].last='-1',
 x=>x.stars.unknown=true,x=>x.log[key].due=-5,x=>x.tests[0].pos=20
]){
 const bad=copy(profile);breakIt(bad.gk);
 assert.throws(()=>engine.validate(bad),/Invalid GK/)
}
for(const version of ['MP7','MP6','MP5','MP2']){
 const old=copy(profile);delete old.gk;old.version=version;
 const migrated=engine.validate(old);
 assert.equal(migrated.version,db.version);assert.deepEqual(migrated.gk,desk.clean())
}
const fields={gkNotes:'notes',gkStars:'stars',gkProgress:'log',gkTests:'tests',gkRun:'run'};
for(const [field,name] of Object.entries(fields)){
 const snap=copy(profile);
 engine.erase(snap,'A0',[field]);assert.deepEqual(snap,profile);
 engine.erase(snap,'*',[field]);assert.deepEqual(snap.gk,{...g,[name]:desk.clean()[name]});
 engine.validate(snap)
}
console.log('Passed 180 explained PYQs, 35 lessons, 35 new questions, 16 exclusions, daily review, test scoring, backup migration and five scoped resets.');
if(db.gk.guide){
 const {guide,recall,pairs,expanded,sets,route}=desk;
 assert.equal(guide.length,35);
 assert.equal(new Set(route).size,35);
 assert.equal(recall.length,db.revision?1553:1087);
 assert.equal(pairs.length,db.revision?238:169);
 assert.equal(sets.length,db.revision?238:169);
 assert.equal(expanded.length,db.revision?1791:1256);
 assert.equal(desk.subset(g,'extra').length,35);
 assert.ok(desk.subset(g,'dated').length>100);
 for(const [i,chapter] of guide.entries()){
  assert.equal(chapter.shifts,new Set(units[i].ids.map(k=>cards[k].r.shift)).size);
  for(const [name,url] of chapter.refs){
   assert.ok(name.length>2);
   assert.equal(new URL(url).protocol,'https:')
  }
  for(const table of chapter.sets){
   assert.equal(new Set(table.rows.map(r=>r[0])).size,table.rows.length);
   for(const [j,k] of table.keys.entries()){
    const q=cards[k];
    assert.equal(q.unit,i);
    assert.equal(new Set(q.o).size,4);
    assert.equal(q.label,table.label);
    if(q.kind==='recall'){
     assert.equal(q.o[q.key],table.rows[j][0]);
     assert.ok(q.s.endsWith(table.rows[j][1]));
     assert.ok(q.contrast.length===3&&q.contrast.every(([a])=>a!==q.o[q.key]&&q.o.includes(a)))
    }else{
     const matches=q.s.split('\n').slice(1).map(s=>table.rows.some(([a,b])=>s.endsWith('. '+a+' — '+b)));
     assert.equal(matches.length,2);
     assert.equal(q.key,[[3,1],[0,2]][Number(matches[0])][Number(matches[1])])
    }
   }
  }
 }
 for(const [i,stage] of db.gk.stages.entries()){
  assert.equal(new Set(stage).size,[11,17,23][i]);
  if(i)assert.ok(db.gk.stages[i-1].every(j=>stage.includes(j)));
  assert.equal(new Set(stage.map(j=>units[j].topic)).size,7);
  const keys=stage.flatMap(j=>units[j].ids).filter(k=>!cards[k].note);
  const counts=shifts.map(s=>keys.filter(k=>cards[k].r.shift===s).length);
  assert.equal(Math.min(...counts),[6,10,13][i]);
  assert.equal(Math.max(...counts),[11,12,16][i])
 }
 const legacy=copy(profile);legacy.version='MP8';
 assert.deepEqual(engine.validate(legacy),profile);
 const temp=engine.clean();
 for(let j=0;j<25;j++){
  const run=desk.start(temp.gk,now+j,Math.random,'guide');
  assert.equal(new Set(run.keys.map(k=>cards[k].unit+'-'+cards[k].set)).size,20);
  assert.equal(run.keys.filter(k=>cards[k].kind==='pair').length,7);
  assert.deepEqual(groups.map((_,i)=>run.keys.filter(k=>cards[k].topic===i).length),[3,3,3,3,2,3,3]);
  assert.deepEqual(engine.validate(copy(temp)),temp);
  run.picks=run.keys.map(k=>cards[k].key);
  assert.equal(desk.finish(temp.gk).net,20)
 }
 const mixed=copy(temp);
 mixed.gk.tests[0].keys[0]=ids[0];assert.throws(()=>engine.validate(mixed));
 assert.equal(temp.history.length,0);
 assert.ok(!JSON.stringify(temp).includes(cards[recall[0]].s));
 console.log('Passed all handbook clues, pair keys, study stages, V8 records and 25 mixed tests.')
}
if(db.revision===1){
 const added=desk.subset(profile.gk,'added'),rewritten=desk.subset(profile.gk,'clarified');
 assert.equal(added.length,535);
 assert.equal(rewritten.length,16);
 assert.equal(desk.sets.filter(t=>t.added).length,69);
 for(const id of ids.concat(added,rewritten))assert.ok(cards[id].links?.length);
 const sample=engine.clean();
 for(const id of rewritten){
  const q=cards[id],orig=cards[q.fromPYQ];
  assert.ok(orig.note && q.cue!==orig.cue && !q.note);
  desk.record(sample.gk,orig.id,orig.key,500,now);
  desk.record(sample.gk,id,q.key,500,now);
  assert.equal(sample.gk.log[orig.id].n,0);
  assert.equal(sample.gk.log[id].ok,1);
 }
 assert.deepEqual(engine.validate(copy(sample)),sample);
 assert.equal(Object.keys(db.archive91).length,438);
 const earlier=engine.clean();
 for(const p of Object.values(engine.catalog)){
  const attempt=engine.begin(p,120,true,false,now);
  delete attempt.revision;
  attempt.refs=attempt.refs.map(k=>k.replace(/^v91-/,''));
  for(const [i,ref] of attempt.refs.entries()){
   const original=db.archive91[ref];
   if(original){
    const item=engine.item(attempt,i);
    assert.ok(item.archived);
    assert.deepEqual([item.id,item.s,item.o,item.k],[original.id,original.s,original.o,original.k]);
    assert.notEqual(item.id,engine.keys[p.refs[i]].id);
   }
  }
  earlier.active[p.id]=attempt;
 }
 assert.deepEqual(engine.validate(copy(earlier)),earlier);
 console.log('Passed V9.1 practice filters, citations, archive and V9 active attempt imports.')
}
