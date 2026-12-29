// Section sequence and sizes observed in the nine supplied 2025 papers.
const ExamFormat = (() => {
  const order = [
    ['reasoning','Reasoning',20], ['ga','General Awareness',20],
    ['maths','Numerical Ability',20], ['english','English',20], ['hindi','Hindi',20],
    ['d1','D1',20], ['d2','D2',20], ['d3','D3',20], ['d4','D4',20],
    ['d5','D5',10], ['teaching','Teaching Methodology',10]
  ].map(([id,title,count],i)=>Object.freeze({id,title,count,part:i<5?'A':'B'}));

  function layout(mode) {
    let offset=0;
    const sections=order.filter(x=>mode==='full'||x.id===mode||x.part===mode).map(x=>{
      const start=offset;
      offset+=x.count;
      return Object.freeze({...x,start,end:offset});
    });
    if (!sections.length) throw RangeError('Unknown paper mode');
    return Object.freeze({mode,sections:Object.freeze(sections),size:offset,minutes:offset*0.6});
  }
  function session(mode,locked=true) {
    layout(mode);
    return {mode,locked:Boolean(locked),current:0,closed:[]};
  }
  function current(run) {
    const active=layout(run.mode).sections[run.current];
    if(!active || run.closed.includes(active.id)) throw Error('Invalid section state');
    return active;
  }
  function canOpen(run,index) {
    const active=current(run);
    if(!Number.isInteger(index)||index<0||index>=layout(run.mode).size)return false;
    return !run.locked||(index>=active.start && index<active.end);
  }
  function stats(run,rows) {
    const paper=layout(run.mode);
    if(rows.length!==paper.size)throw Error('Question count differs from paper size');
    return paper.sections.map(section=>{
      const list=rows.slice(section.start,section.end);
      const answered=list.filter(x=>x.a).length;
      return {...section,answered,skipped:list.length-answered,marked:list.filter(x=>x.mark).length,
        ms:list.reduce((sum,x)=>sum+x.ms,0)};
    });
  }
  // A two-step transition lets the UI warn about unattempted items before closing a section.
  function request(run,target,rows) {
    const active=current(run);
    const next=layout(run.mode).sections[target];
    if(!Number.isInteger(target)||!next||target===run.current||run.closed.includes(next.id))
      throw RangeError('Section unavailable');
    if(run.locked && target!==run.current+1)throw RangeError('Sections must be taken in order');
    const {skipped,marked}=stats(run,rows)[run.current];
    return {from:active.id,to:next.id,target,skipped,marked,requiresLock:run.locked};
  }
  function advance(run,proposal,rows,confirmed=false) {
    const expected=request(run,proposal.target,rows);
    if(Object.keys(expected).some(k=>expected[k]!==proposal[k]))throw Error('Review the updated section summary');
    if(run.locked&&!confirmed)throw Error('Section lock needs confirmation');
    return {...run,current:expected.target,closed:run.locked?[...run.closed,expected.from]:[]};
  }
  return Object.freeze({layout,session,current,canOpen,stats,request,advance});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=ExamFormat;
