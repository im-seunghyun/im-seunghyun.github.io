"""Synchronize static bilingual content and asset cache IDs for a no-build site."""
from pathlib import Path
from html import escape
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote
import hashlib,re,subprocess,sys
root=Path(__file__).resolve().parents[1]
VOID={'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
ASSETS={'.js','.css','.woff2','.png','.webp','.ico','.svg','.jpg','.jpeg'}
def cache_url(value,folder):
    u=urlsplit(value)
    if not u.path or u.scheme or u.netloc or u.path.startswith('/'):return value
    target=(folder/unquote(u.path)).resolve()
    if target.suffix.lower() not in ASSETS:return value
    assert target.is_relative_to(root) and target.is_file(),value
    stamp=hashlib.sha256(target.read_bytes()).hexdigest()[:12]
    return u.path+'?v='+stamp+('#'+u.fragment if u.fragment else '')
def spans(attrs):
    return ''.join(f'<span class="text-{lang}" lang="{lang}">{escape(attrs["data-"+lang].replace(chr(92)+"n",chr(10)),quote=False)}</span>' for lang in ('ko','en'))
class Prepare(HTMLParser):
    def __init__(self,source,path):
        super().__init__(convert_charrefs=True)
        self.source=source;self.path=path;self.offsets=[0]
        for line in source.splitlines(keepends=True):self.offsets.append(self.offsets[-1]+len(line))
        self.stack=[];self.patches=[]
    def pos(self):
        line,col=self.getpos();return self.offsets[line-1]+col
    def handle_starttag(self,tag,pairs):
        attrs=dict(pairs);raw=self.get_starttag_text();pos=self.pos()
        revised=raw
        # Match the original quoted value, preserving every unrelated attribute.
        for key in ('href','src'):
            if attrs.get(key):
                val=attrs[key];new=cache_url(val,self.path.parent)
                if new!=val:
                    pattern=r'(?<![\w-])'+key+r'=(["\'])(.*?)\1'
                    revised,n=re.subn(pattern,lambda m:key+'='+m[1]+escape(new,quote=True)+m[1],revised,count=1)
                    assert n==1,(self.path,key)
        if revised!=raw:self.patches.append((pos,pos+len(raw),revised))
        if tag not in VOID:self.stack.append((tag,pos+len(raw),attrs))
    def handle_startendtag(self,tag,pairs):
        self.handle_starttag(tag,pairs)
        if tag not in VOID:self.stack.pop()
    def handle_endtag(self,tag):
        assert self.stack and self.stack[-1][0]==tag,(self.path,tag,self.stack[-1:] )
        _,start,attrs=self.stack.pop()
        if 'data-static-text' in attrs:
            assert 'data-ko' in attrs and 'data-en' in attrs
            value=spans(attrs)
            if self.source[start:self.pos()]!=value:self.patches.append((start,self.pos(),value))
    def result(self):
        self.feed(self.source);self.close()
        assert not self.stack,self.path
        out=self.source
        for a,b,v in sorted(self.patches,reverse=True):out=out[:a]+v+out[b:]
        return out
def main():
    subprocess.run([sys.executable,str(root/'tools/sync_cards.py')],check=True)
    # Fonts are immutable dependencies of the CSS; preload and CSS use the same ID.
    css=root/'assets/site.css'
    value=css.read_text()
    value=re.sub(r'url\("((?:fonts/)[^"]+)"\)',lambda m:'url("'+cache_url(m[1],css.parent)+'")',value)
    css.write_text(value)
    for p in sorted(root.rglob('*.html')):
        s=p.read_text();p.write_text(Prepare(s,p).result())
    print('Prepared bilingual markup and content-based asset cache IDs.')
if __name__=='__main__':main()
