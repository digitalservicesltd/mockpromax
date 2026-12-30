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
assert.equal(rows[1].activeMs,4000);
assert.equal(rows[1].slow,false);
assert.equal(eventsFor(rows[1]).excess,0);
assert.equal(rows[0].activeMs,7000);
assert.equal(rows[0].slow,true);
assert.equal(eventsFor(rows[0]).excess,2000);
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

const readLocal=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const {readinessSample,readinessStats}=vm.runInNewContext(readLocal('performance.js')+'\n'+readLocal('readiness.js')+'\n;({readinessSample,readinessStats})',{engine,sum});
function timedFull(number,idx,correct,wrong){
 const p=engine.get('Full'+number),start=idx*10000000;
 const r=engine.begin(p,120,true,false,start);
 r.at=r.end=r.deadline;
 r.rows.forEach((x,i)=>{
  const key=engine.keys[r.refs[i]].k;
  x.a=i<correct?key:i<correct+wrong?(key+1)%4:-1;
  x.reason=i===correct?4:0;
  x.m=i<correct?4000:50000;
 });
 return r
}
const basic=[timedFull(0,1,80,20),timedFull(1,2,100,20),timedFull(2,3,120,20)];
const raw=[...basic,timedFull(0,5,200,0),timedFull(3,9,0,0)];
for(const props of [{locked:false},{trial:true},{paper:'Full4.1'},{deadline:100},{start:undefined},{end:undefined}])raw.unshift({...timedFull(4,8,155,2),...props});
const sample=readinessSample(raw),windowStats=readinessStats(sample);
assert.deepEqual([...sample.map(s=>s.r.paper)],['Full2','Full1','Full0']);
assert.equal(windowStats.full,95);
assert.equal(windowStats.a,100);
assert.equal(windowStats.b,0);
assert.equal(windowStats.math,0);
assert.equal(windowStats.teach,0);
assert.equal(windowStats.bands[0].skipDelta,-300);
assert.equal(windowStats.bands[1].skipDelta,15);
assert.equal(windowStats.bands[2].skipDelta,.75);
assert.ok(windowStats.weak.length>0);
assert.equal(readinessSample(Array.from({length:7},(_,i)=>timedFull(i,i,30,10))).length,5);
basic[0].hideWeak=true;basic[1].rows[100].away=500;basic[1].rows[101].away=null;
assert.equal(readinessStats(readinessSample(basic)).bands[1].n,38);
console.log('Passed readiness median, part scores, distinct first runs, skip effects, timing exclusions and revision reset.');

// The timer runs continuously. Pace can be below target even if the total is high.
const helpers=vm.runInNewContext(
 fs.readFileSync(__dirname+'/session.js','utf8')+'\n'+fs.readFileSync(__dirname+'/review.js','utf8')+
 '\n;({countdown,stuck,matchesReview,flaggedList})',
 {document:{addEventListener(){}},pad:n=>String(n).padStart(2,'0'),current:{},
  btn:(text,fn)=>'['+fn+']',labels:[],statusOf:()=>0});
assert.equal(helpers.countdown(7200000),'02:00:00');
assert.equal(helpers.countdown(59999),'00:01:00');
assert.equal(helpers.countdown(-1),'00:00:00');
assert.equal(helpers.stuck(rows[1]),false);
assert.equal(helpers.matchesReview(rows[1],13),true);
assert.equal(helpers.stuck({...rows[1],v:3}),true);
assert.equal(helpers.stuck({...rows[1],c:[[1],[2],[1]]}),true);
const statusRows={rows:[{v:1,a:3},{v:1,a:1,f:true},{v:1,a:-1},{v:0,a:-1},{v:1,a:-1,f:true},{v:0,a:-1}]};
const links=helpers.flaggedList(statusRows,{start:1,end:5});
assert.deepEqual(links.match(/move\(\d+\)/g).sort(),['move(1)','move(2)','move(3)','move(4)']);
console.log('Passed remaining-time formatting, section-only links and pace flags.');
