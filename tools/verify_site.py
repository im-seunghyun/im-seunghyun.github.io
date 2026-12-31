"""Offline release checks; Python standard library only (optional Node syntax checks)."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,parse_qs,unquote
import hashlib,json,re,shutil,subprocess
ROOT=Path(__file__).resolve().parents[1]
VOID={'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
class Node:
    def __init__(self,tag,attrs=()):self.tag=tag;self.attrs=dict(attrs);self.parts=[]
    @property
    def children(self):return [c for c in self.parts if isinstance(c,Node)]
    @property
    def text(self):return ''.join(c.text if isinstance(c,Node) else c for c in self.parts)
    def walk(self):
        yield self
        for c in self.children:yield from c.walk()
    def attr(self,k):return self.attrs.get(k)
class Page(HTMLParser):
    def __init__(self,path):
        super().__init__(convert_charrefs=True)
        self.path=path;self.root=Node('document');self.stack=[self.root]
        self.feed(path.read_text());self.close();assert len(self.stack)==1,path
        self.nodes=list(self.root.walk())
        self.ids={n.attr('id') for n in self.nodes if n.attr('id')}
        assert len(self.ids)==sum(bool(n.attr('id')) for n in self.nodes),path
    def handle_starttag(self,tag,attrs):
        n=Node(tag,attrs);self.stack[-1].parts.append(n)
        if tag not in VOID:self.stack.append(n)
    def handle_startendtag(self,tag,attrs):
        self.handle_starttag(tag,attrs)
        if tag not in VOID:self.stack.pop()
    def handle_endtag(self,tag):
        assert self.stack[-1].tag==tag,(self.path,tag);self.stack.pop()
    def handle_data(self,data):self.stack[-1].parts.append(data)
def fingerprint(p):return hashlib.sha256(p.read_bytes()).hexdigest()[:12]
def check_url(path,url,pages):
    u=urlsplit(url)
    if u.scheme or u.netloc:return
    dest=(path.parent/unquote(u.path)).resolve() if u.path else path
    if dest.is_dir():dest=dest/'index.html'
    assert dest.is_relative_to(ROOT) and dest.is_file(),(path,url)
    if dest.suffix=='.html' and u.fragment:assert u.fragment in pages[dest].ids,(path,url)
    if dest.suffix in {'.js','.css','.woff2','.png','.webp','.ico','.svg','.jpg','.jpeg'}:
        assert parse_qs(u.query).get('v')==[fingerprint(dest)],(path,url)
def main():
    pages={p:Page(p) for p in ROOT.rglob('*.html')}
    assert ROOT/'index.html' in pages and ROOT/'apps/index.html' in pages
    for path,page in pages.items():
        nodes=page.nodes
        assert sum(n.tag=='h1' for n in nodes)==1 and sum(n.tag=='main' for n in nodes)==1,path
        assert all((n.attr('data-ko') is None)==(n.attr('data-en') is None) for n in nodes),path
        for n in nodes:
            if 'data-static-text' in n.attrs:
                assert [c.attr('lang') for c in n.children]==['ko','en'],(path,n.tag)
                for c in n.children:
                    lang=c.attr('lang')
                    assert c.attr('class')=='text-'+lang and c.text==n.attr('data-'+lang).replace('\\n','\n'),(path,n.tag,c.text)
            if n.tag=='img':assert n.attr('alt') is not None and int(n.attr('width'))>0 and int(n.attr('height'))>0,path
            for k in ('href','src'):
                if n.attr(k):check_url(path,n.attr(k),pages)
        early=next(i for i,n in enumerate(nodes) if n.tag=='script' and 'assets/locale.js?' in n.attr('src'))
        css=next(i for i,n in enumerate(nodes) if n.tag=='link' and n.attr('rel')=='stylesheet')
        assert early<css,path
        assert any(n.tag=='link' and n.attr('as')=='font' and 'site-sans-core.woff2?' in n.attr('href') and n.attr('crossorigin')=='anonymous' for n in nodes),path
        print('PASS',path.relative_to(ROOT),'bilingual markup, accessibility and local asset/link checks')
    data=json.loads((ROOT/'assets/apps.js').read_text().split('=',1)[1].strip().rstrip(';'))
    homepage=pages[ROOT/'index.html']
    deck=next(n for n in homepage.nodes if 'data-home-deck' in n.attrs)
    expected=sorted(data,key=lambda a:not a['featured'])[:6]
    assert len(deck.children)==len(expected)
    for i,(slide,app) in enumerate(zip(deck.children,expected)):
        assert ('inert' in slide.attrs)==(i!=0)
        card=slide.children[0];assert card.attr('data-app-id')==app['id']
    controls=next(n for n in homepage.nodes if 'data-deck-controls' in n.attrs)
    assert len([n for n in controls.children if 'data-deck-index' in n.attrs])==(len(expected) if len(expected)>1 else 0)
    catalog=pages[ROOT/'apps/index.html']
    assert [n.attr('data-app-id') for n in catalog.nodes if 'data-app-id' in n.attrs]==[a['id'] for a in data]
    for page in [homepage,catalog]:
        for card in (n for n in page.nodes if 'data-app-id' in n.attrs):
            app=next(a for a in data if a['id']==card.attr('data-app-id'))
            desc=next(n for n in card.walk() if n.tag=='p')
            assert [desc.attr('data-ko'),desc.attr('data-en')]==[app['description']['ko'],app['description']['en']]
    for css in (ROOT/'assets').glob('*.css'):
        value=css.read_text()
        no_comments=re.sub(r'/\*.*?\*/','',value,flags=re.S)
        assert no_comments.count('{')==no_comments.count('}'),css
        for u in re.findall(r'url\(["\']?([^)"\']+)',value):check_url(css,u,pages)
    assert (ROOT/'.nojekyll').is_file()
    assert not (ROOT/'_headers').exists()
    v=json.loads((ROOT/'version.json').read_text())
    assert f"{v['version']} (Build{v['build']:02})" in (ROOT/'CHANGELOG.md').read_text()
    if shutil.which('node'):
        for js in (ROOT/'assets').glob('*.js'):subprocess.run(['node','--check',str(js)],check=True)
    print('PASS pre-rendered carousel, catalog consistency, version, deployment and asset cache IDs')
if __name__=='__main__':main()
