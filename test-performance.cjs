// Synthetic regression fixture. Milliseconds are injected so no wall clock is needed.
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const tests=Array.from({length:45},(_,i)=>Array.from({length:11},(_,j)=>
 Array.from({length:j<9?20:10},(_,k)=>({
  id:i+'-'+j+'-'+k,k:k%4,m:5,family:k%12,t:'T'+(k%4),
  passage:[3,4].includes(j)&&k>=15?'Passage '+i:undefined
 }))));
const engine=require('./core.js')({version:'MP2',subjects:Array(11).fill('Subject'),tests,pilots:[]});
const sum=(xs,fn)=>xs.reduce((a,x)=>a+fn(x),0);
const {summarise,eventsFor}=vm.runInNewContext(fs.readFileSync(__dirname+'/performance.js','utf8')+'\n;({summarise,eventsFor})',{engine,sum});
const state=engine.clean(),r=engine.begin(engine.get('S0_0'),1,false,false,1000);
engine.go(r,1,5000);
engine.visibility(r,true,6000);
engine.visibility(r,false,12000);
engine.go(r,0,15000);
engine.answer(r,0,16000);
engine.answer(r,1,18000);
r.rows[0].note='Look at the units';r.rows[0].reason=3;
r.end=r.at;state.history.push(r);
const rows=engine.detail(r),stats=summarise(rows);
assert.equal(stats.time,17000);
assert.equal(stats.revisit,3000);
assert.equal(stats.away,6000);
assert.equal(stats.medianAttempt,7000);
assert.equal(stats.swing,-1.25);
assert.equal(stats.net,-0.25);
assert.equal(rows[0].first,4000);
assert.equal(eventsFor(rows[1]).excess,5000);
const restore=x=>engine.validate(JSON.parse(JSON.stringify(x)));
const legacy=restore(state);
for(const x of legacy.history[0].rows){delete x.first;delete x.away}
const older=summarise(engine.detail(restore(legacy).history[0]));
assert.equal(older.away,null);assert.equal(older.revisit,null);assert.equal(older.net,stats.net);
const malformed=restore(state);malformed.history[0].rows[1].away=10001;
assert.throws(()=>restore(malformed));
const erased=restore(state);
engine.erase(erased,r.paper,['notes','time']);
assert.equal(erased.history[0].rows[0].note,undefined);
const cleared=summarise(engine.detail(restore(erased).history[0]));
assert.equal(cleared.away,null);assert.equal(cleared.time,null);assert.equal(cleared.swing,-1.25);
engine.erase(erased,r.paper,['changes']);
assert.equal(restore(erased).history[0].rows[0].c.length,0);
assert.equal(engine.stats(engine.detail(erased.history[0])).net,-.25);
const deadline=engine.begin(engine.get('A0'),1,true,false,1000);
engine.visibility(deadline,true,2000);engine.visibility(deadline,false,98000);
assert.equal(deadline.rows[0].away,59000);assert.equal(deadline.rows[0].m,60000);
const seen=engine.fresh(3,2,[]),more=engine.fresh(3,2,seen);
assert.equal(seen.length,10);assert.equal(more.length,10);
assert.equal(more.filter(k=>engine.keys[k].passage).length,5);
assert.ok(more.every(k=>!seen.includes(k)));
assert.equal(new Set(more.slice(0,5).map(k=>engine.keys[k].family)).size,5);
console.log('Passed first visit, return time, away time, deadline, score delta, legacy import, scoped erasure and unseen drills.');

const goals=restore(state);
goals.targets=[65,45];assert.deepEqual(restore(goals).targets,[65,45]);
engine.erase(goals,'*',['targets']);assert.equal(restore(goals).targets,undefined);
goals.targets=[105,50];assert.throws(()=>restore(goals));
