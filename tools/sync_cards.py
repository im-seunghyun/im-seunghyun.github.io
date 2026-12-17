"""Regenerate static fallback cards after editing assets/apps.js (Python standard library)."""
from pathlib import Path
from html import escape
import json,re
root=Path(__file__).resolve().parents[1]
apps=json.loads((root/'assets/apps.js').read_text().split('=',1)[1].strip().rstrip(';'))
def card(a,prefix):
 def bi(tag,cls,ko,en,extra=''):
  return f'<{tag} class="{cls}" data-ko="{escape(ko)}" data-en="{escape(en)}"{extra}>{escape(ko)}</{tag}>'
 return '<article class="product"><div class="productcopy">'+bi('div','app-status',a['status']['ko'],a['status']['en'])+'<h3>'+escape(a['name'])+'</h3>'+bi('p','',a['description']['ko'],a['description']['en'])+bi('a','more','앱 자세히 보기 →','View '+a['name']+' →',f' href="{prefix}apps/{escape(a["id"])}/index.html"')+f'</div><div class="visual"><img src="{prefix}{escape(a["image"])}" width="{int(a["width"])}" height="{int(a["height"])}" alt="{escape(a["name"])}" class="app-icon"></div></article>'
for path,prefix,items in [('index.html','',sorted(apps,key=lambda a:not a['featured'])[:6]),('apps/index.html','../',apps)]:
 p=root/path;s=p.read_text();s=re.sub(r'(<div class="products">).*?(</article>\s*</div>)',lambda m:m[1]+''.join(card(a,prefix) for a in items)+'</div>',s,count=1,flags=re.S);p.write_text(s)
