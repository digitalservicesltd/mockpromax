"""Build a private, portable pilot using a local data file."""
import sys,json
from pathlib import Path
base=Path(__file__).parent
data=json.loads(Path(sys.argv[1]).read_text(encoding='utf8'))
assert len(data['questions'])==20 and len(data['index'])==1800
assert all(len(q['options'])==4 and q['key'] in (1,2,3,4) for q in data['questions'])
content=(base/'index.html').read_text()
content=content.replace('<link rel="stylesheet" href="style.css">','<style>'+(base/'style.css').read_text()+'</style>')
content=content.replace('application/json">{}','application/json">'+json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c'))
content=content.replace('<script src="private-loader.js"></script>', '')
content=content.replace('<script src="../exam-format.js"></script>', '')
content=content.replace('<script src="app.js"></script>','<script>'+(base.parent/'exam-format.js').read_text()+'\n'+(base/'app.js').read_text()+'</script>')
names={'Reasoning':'Last-Nail-Reasoning.html','Numerical Ability':'MockProMax-Numerical.html'}
subject=data['questions'][0]['section']
assert all(q['section']==subject for q in data['questions'])
out=base/'dist'/names[subject]
out.parent.mkdir(exist_ok=True)
out.write_text(content,encoding='utf8')
