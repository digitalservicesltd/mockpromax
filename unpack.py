"""Extract question data from an owner's trusted offline build without executing it."""
from pathlib import Path
import sys,json
html=Path(sys.argv[1]).read_text(encoding='utf8')
text=html.split('id="pack" type="application/json">',1)[1].split('</script>',1)[0]
data=json.loads(text)
if len(data['tests'])!=45 or len(data['index'])!=1800:
    raise ValueError('Select an integrated release')
dest=Path(__file__).parent/'private'/'desk.json'
dest.parent.mkdir(exist_ok=True)
with dest.open('x',encoding='utf8') as f:
    f.write(text)
