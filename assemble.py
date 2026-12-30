"""Bundle the app and a private data file for use offline."""
from pathlib import Path
import json,sys,hashlib
base=Path(__file__).parent
data=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
assert len(data['index'])==1800 and len(data['tests'])==45
raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
digest=hashlib.sha256(raw.encode()).hexdigest()
s=(base/'index.html').read_text()
s=s.replace('<link rel="stylesheet" href="desk.css">','<style>'+(base/'desk.css').read_text()+'</style>')
for f in ('exam-format.js','gk-core.js','core.js','insights.js','pyq.js','session.js','validation.js','performance.js','readiness.js','practice.js','review.js','gk.js','desk.js'):
 src=(base/f).read_text()
 if f=='desk.js' and digest not in src:print('Update the private digest for the public importer:',digest)
 s=s.replace('<script src="'+f+'"></script>','<script>'+src+'</script>')
s=s.replace('application/json">{}</script>','application/json">'+raw+'</script>')
out=base/'dist'/'MockProMax.html'
out.parent.mkdir(exist_ok=True)
out.write_text(s,encoding='utf-8')
