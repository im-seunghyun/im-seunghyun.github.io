"""Regenerate the pre-rendered cards and carousel controls from assets/apps.js."""
from pathlib import Path
from html import escape
import json,re
root=Path(__file__).resolve().parents[1]
apps=json.loads((root/'assets/apps.js').read_text().split('=',1)[1].strip().rstrip(';'))
assert isinstance(apps,list) and len({a['id'] for a in apps})==len(apps)
def esc(v):return escape(str(v),quote=True)
def text_spans(ko,en):
    return ''.join(f'<span class="text-{lang}" lang="{lang}">{escape(v,quote=False)}</span>' for lang,v in [('ko',ko),('en',en)])
def bi(tag,cls,ko,en,extra=''):
    return f'<{tag} class="{cls}" data-ko="{esc(ko)}" data-en="{esc(en)}" data-static-text=""{extra}>{text_spans(ko,en)}</{tag}>'
def card(a,prefix,lazy=False):
    ko=a['name'];en=a.get('nameEn',ko)
    link_attrs=f' href="{prefix}apps/{esc(a["id"])}/index.html" aria-label="{esc(ko)} 앱 자세히 보기" data-aria-ko="{esc(ko)} 앱 자세히 보기" data-aria-en="View {esc(en)} app details"'
    img=f'<img src="{prefix}{esc(a["image"])}" width="{int(a["width"])}" height="{int(a["height"])}" alt="{esc(ko)}" data-alt-ko="{esc(ko)}" data-alt-en="{esc(en)}" class="app-icon" decoding="async"'+(' loading="lazy"' if lazy else '')+'>'
    attrs=f' data-app-id="{esc(a["id"])}" data-category="{esc(a["category"])}" data-keywords="{esc(a.get("keywords",""))}"'
    return '<article class="product"'+attrs+'><div class="productcopy">'+bi('div','app-status',a['status']['ko'],a['status']['en'])+bi('h3','',ko,en)+bi('p','',a['description']['ko'],a['description']['en'])+bi('a','more','자세히 보기 →','View details →',link_attrs)+'</div><div class="visual">'+img+'</div></article>'
def block(s,key,value):
    start=f'<!-- {key}:start -->';end=f'<!-- {key}:end -->'
    assert s.count(start)==1 and s.count(end)==1,key
    a,b=s.index(start)+len(start),s.index(end)
    assert a<=b
    return s[:a]+value+s[b:]
def controls(items):
    def arrow(ko,en,nav):
        return f'<button type="button" disabled data-deck-action="{nav}" aria-label="{ko}" data-aria-ko="{ko}" data-aria-en="{en}"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20"><path d="M12 4l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.6"/></svg></button>'
    if len(items)<2:return ''
    dots=''.join(f'<button class="dot" type="button" disabled data-deck-index="{i}" aria-label="{esc(a["name"])}" data-aria-ko="{esc(a["name"])}" data-aria-en="{esc(a.get("nameEn",a["name"]))}" aria-current="{str(i==0).lower()}"></button>' for i,a in enumerate(items))
    return arrow('이전 앱','Previous app','prev')+dots+arrow('다음 앱','Next app','next')
items=sorted(apps,key=lambda a:not a['featured'])[:6]
home=root/'index.html'
s=home.read_text()
slides=''.join(f'<div class="products" data-deck-slide=""'+(' inert="" aria-hidden="true"' if i else '')+'>'+card(a,'')+'</div>' for i,a in enumerate(items))
s=block(s,'home-cards',slides)
s=block(s,'home-controls',controls(items))
home.write_text(s)
p=root/'apps/index.html';s=p.read_text()
s=block(s,'catalog-cards',''.join(card(a,'../',i>=3) for i,a in enumerate(apps[:12])))
s=block(s,'catalog-more',''.join(card(a,'../',True) for a in apps[12:]))
# Update count attributes; prepare_site.py synchronizes the visible bilingual spans.
s,n=re.subn(r'(<p\b[^>]*\bid="count"[^>]*\bdata-ko=")[^"]*(" data-en=")[^"]*(")',lambda m:m[1]+f'총 {len(apps)}개의 앱'+m[2]+f'{len(apps)} '+('app' if len(apps)==1 else 'apps')+m[3],s,count=1)
assert n==1
p.write_text(s)
