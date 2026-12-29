"""Recover a trusted private question bank from an exported pilot."""
import sys,json
from pathlib import Path
src=Path(sys.argv[1]).read_text(encoding='utf8')
data=json.loads(src.split('id="bank" type="application/json">',1)[1].split('</script>',1)[0])
assert len(data['index'])==1800 and len(data['questions'])==20
names={'Reasoning':'bank.json','Numerical Ability':'maths.json'}
dest=Path(__file__).parent/'private'/names[data['questions'][0]['section']]
dest.parent.mkdir(exist_ok=True)
with dest.open('x',encoding='utf8') as f:
    json.dump(data,f,ensure_ascii=False,separators=(',',':'))
