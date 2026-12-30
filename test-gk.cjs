// node test-gk.cjs path/to/private-file.html
'use strict';
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync(process.argv[2]||'dist/MockProMax.html','utf8');
const db=JSON.parse(html.split('<script id="pack" type="application/json">')[1].split('</script>')[0]);
const engine=require('./core.js')(db),desk=engine.gk;
const {groups,units,cards,all,ids,extra,shifts}=desk;
const copy=o=>JSON.parse(JSON.stringify(o));
assert.equal(db.version,'MP8');
assert.equal(ids.length,180);
assert.equal(units.length,35);
assert.equal(extra.length,35);
assert.equal(new Set(all).size,215);
assert.equal(shifts.length,9);
assert.deepEqual(groups.map(t=>t.ids.length),[28,28,30,27,18,25,24]);
for(const [i,group]of groups.entries()){
 assert.equal(units.filter(u=>u.topic===i).length,5);
}
for(const shift of shifts)assert.equal(ids.filter(k=>cards[k].r.shift===shift).length,20);
assert.equal(new Set(all.map(k=>cards[k].why)).size,215);
assert.equal(new Set(all.map(k=>cards[k].s)).size,215);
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
 }else assert.equal(k,u.bonus);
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
