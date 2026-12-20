"""Check static links, assets, duplicate IDs and fragment targets."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit,unquote

class Inspect(HTMLParser):
    def handle_starttag(self,tag,attrs):
        for k,v in attrs:
            if k=='id':
                assert v not in ids[p],(p,v)
                ids[p].add(v)
            if k in ('href','src') and v:
                links.append((p,urlsplit(v)))

ids={}
links=[]
for p in Path('_site').resolve().rglob('*.html'):
    ids[p]=set()
    Inspect().feed(p.read_text())
assert ids
for p,u in links:
    if u.scheme or u.netloc:
        continue
    target=(p.parent/unquote(u.path)).resolve() if u.path else p
    if target.is_dir():
        target=target/'index.html'
    assert target.is_file(),(p,u)
    if u.fragment:
        assert unquote(u.fragment) in ids[target],(p,u)
print(len(ids),'páginas y',len(links),'referencias verificadas')
