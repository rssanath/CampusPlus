"""Pack the local static app into a single offline HTML document. Python 3.9+."""
import base64
import json
import re
import sys
from pathlib import Path

root = Path(__file__).resolve().parent.parent
dist = root / 'dist'
output = Path(sys.argv[1]) if len(sys.argv) > 1 else root / 'CampusPlus.html'

def read(name):
    return (dist / name).read_text(encoding='utf-8')

def embed(name):
    ext = Path(name).suffix
    mime = {'.woff':'font/woff', '.webp':'image/webp', '.svg':'image/svg+xml'}[ext]
    body = base64.b64encode((dist / name).read_bytes()).decode('ascii')
    return f'data:{mime};base64,{body}'

def script(match):
    name = match.group(1)
    source = read(name)
    if name == 'app.js':
        photos = sorted((dist/'images').glob('dish*.webp'),key=lambda f:int(f.stem[4:]))
        values = [embed(str(f.relative_to(dist))) for f in photos]
        source = source.replace('images/dish${x.id}.webp','${embeddedDishes[x.id]}')
        source = source.replace('src="mark.svg"', 'src="'+embed('mark.svg')+'"')
        source = source.replace("'use strict';", "'use strict';\nconst embeddedDishes="+json.dumps(values)+";\n",1)
    assert '</script' not in source.lower()
    return '<script>\n'+source+'\n</script>'

html = read('index.html').replace('href="mark.svg"', 'href="'+embed('mark.svg')+'"')
css = re.sub(r'url\(([^)]+)\)', lambda m: 'url("'+embed(m[1])+'")', read('style.css'))
html = html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
html = re.sub(r'<script src="([^"]+)"></script>',script,html)
licenses = '\n'.join(f'{f.name}\n\n{read(f)}\n' for f in sorted(dist.glob('*/*-license.txt')))
assert '</script' not in licenses.lower()
html = html.replace('</body>', '<script type="text/plain" id="licenses">'+licenses+'</script></body>')
assert 'src="images/' not in html and '<script src=' not in html
assert html.count('data:image/webp;base64,') == 10
output.write_text(html,encoding='utf-8')
print('Created',output,output.stat().st_size,'bytes')
