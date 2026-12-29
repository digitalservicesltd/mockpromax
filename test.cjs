const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const html=fs.readFileSync('dist/Last-Nail-Reasoning.html','utf8'),bank=html.split('application/json">')[1].split('</script>')[0];
const app=html.split('<script>')[1].split('</script>')[0];
const state={},elements={};
let now=Date.now();
class Time extends Date{static now(){return now}}
const noop=()=>{},el=k=>elements[k]??={textContent:'',innerHTML:'',selectedIndex:0,value:12,showModal:noop,close:noop,classList:{toggle:noop,contains:noop},getContext:()=>new Proxy({},{get:()=>noop})};
el('#bank').textContent=bank;
function run(){
 const ctx=vm.createContext({document:{body:el('body'),querySelector:el,querySelectorAll:()=>[],addEventListener:noop},window:{scrollTo:noop,addEventListener:noop},setInterval:noop,Date:Time,localStorage:{getItem:k=>state[k],setItem:(k,v)=>state[k]=v}});
 vm.runInContext(app,ctx);return c=>vm.runInContext(c,ctx)
}
let js=run();
assert.match(el('main').innerHTML,/Practice desk/);
js('audit()');assert.match(el('main').innerHTML,/48 answer differences/);
js('home();start()');now+=3000;js('choose(1);choose(2);mark()');now+=2000;js('choose(1);go(2);go(1)');
js=run();assert.equal(js('s.rows[1].visits'),2);assert.equal(js('s.pos'),1);
now+=1000;js('confirmEnd();finish()');assert.equal(js('info(report).score'),0.75);
assert.equal(js('report.rows[0].ms'),3000);assert.equal(js('report.rows[1].ms'),3000);
assert.equal(js('report.rows[0].mark'),true);assert.equal(js('report.rows[0].changes.length'),2);
el('#filter').selectedIndex=1;js('solutions()');assert.equal((el('#solutions').innerHTML.match(/<details/g)||[]).length,1);
js('home();start();choose(2);choose(0)');now+=800000;js('tick()');assert.equal(js('info(report).time'),720000);assert.equal(js('info(report).score'),0);
js('home();start();qs.forEach((x,i)=>{go(i);choose(x.key)});finish()');assert.equal(js('info(report).score'),20);
js('home();start();qs.forEach((x,i)=>{go(i);choose(x.key%4+1)});finish()');assert.equal(js('info(report).score'),-5);
js('historyView()');assert.equal(js('saved.history.length'),4);
assert.ok(js('saved.history.every(r=>r.rows.reduce((t,x)=>t+x.ms,0)===r.end-r.start)'));
for(const el of Object.values(elements)) for(const [,handler] of el.innerHTML.matchAll(/onclick="([^"]+)"/g))new vm.Script(handler);
console.log('PASS: navigation, resume, marking, scoring, changes, review filters, clock, timeout, history.');
