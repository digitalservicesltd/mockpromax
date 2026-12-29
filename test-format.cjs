const assert=require('node:assert/strict');
const exam=require('./exam-format.js');
for(const [mode,size] of [['full',200],['A',100],['B',100],['d5',10],['teaching',10],['reasoning',20]]){
 const paper=exam.layout(mode);
 assert.equal(paper.size,size);
 assert.equal(paper.minutes,size*0.6);
 const rows=Array.from({length:size},()=>({a:0,mark:false,ms:2000}));
 let run=exam.session(mode);
 for(let i=0;i<paper.sections.length;i++){
   const section=exam.current(run);
   assert.equal(run.closed.length,i);
   assert.ok(exam.canOpen(run,section.start));
   assert.ok(exam.canOpen(run,section.end-1));
   assert.ok(!exam.canOpen(run,section.start-1));
   assert.ok(!exam.canOpen(run,section.end));
   assert.throws(()=>exam.request(run,i+2,rows));
   assert.throws(()=>exam.request(run,i-1,rows));
   if(i===paper.sections.length-1){assert.throws(()=>exam.request(run,i+1,rows));break}
   const summary=exam.request(run,i+1,rows);
   assert.equal(summary.skipped,section.count);
   assert.throws(()=>exam.advance(run,summary,rows));
   rows[section.start].a=1;rows[section.start].mark=true;
   assert.throws(()=>exam.advance(run,summary,rows,true));
   const fresh=exam.request(run,i+1,rows);
   assert.equal(fresh.skipped,section.count-1);
   assert.equal(fresh.marked,1);
   run=JSON.parse(JSON.stringify(exam.advance(run,fresh,rows,true)));
   assert.ok(!exam.canOpen(run,section.start));
 }
 assert.equal(exam.stats(run,rows).reduce((n,x)=>n+x.ms,0),size*2000);
}
assert.deepEqual(exam.layout('full').sections.slice(-2).map(x=>[x.start,x.end]),[[180,190],[190,200]]);
const rows=Array.from({length:100},()=>({a:0,mark:false,ms:0}));
let free=exam.session('A',false);
free=exam.advance(free,exam.request(free,4,rows),rows);
assert.equal(exam.current(free).id,'hindi');
assert.ok(exam.canOpen(free,0));
free=exam.advance(free,exam.request(free,0,rows),rows);
assert.equal(exam.current(free).id,'reasoning');
console.log('PASS: section sizes, lock, summary, reload, section timing and open practice');
