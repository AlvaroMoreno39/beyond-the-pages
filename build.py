"""Generate independent HTML pages and the shared search index."""
import json, os, re, shutil
from zlib import crc32
from collections import Counter
from pathlib import Path
from datetime import date
import yaml, markdown
from PIL import Image
from jinja2 import Environment, FileSystemLoader
from markupsafe import Markup

out = Path('_site')
if out.exists():
    shutil.rmtree(out)
shutil.copytree('static', out / 'static')
with Image.open('static/libros.webp') as art:
    art.thumbnail((480,320),Image.Resampling.LANCZOS)
    art.save(out/'static/libros-480.webp',quality=84)
site = os.getenv('SITE_URL','').rstrip('/')
env = Environment(loader=FileSystemLoader('templates'), autoescape=True)
nav = {'':'Inicio','biblioteca':'Biblioteca','reviews':'Reseñas','ensenanzas':'Enseñanzas',
       'frases':'Frases','mapas':'Mapas mentales','practica':'Aplicación práctica',
       'estadisticas':'Estadísticas','repaso':'Repaso','sobre-mi':'Sobre mí'}
states = ['Pendiente','Leyendo','Pausado','Terminado','Releyendo']
categories = []
def read(p):
    _,head,body = p.read_text().split('---',2)
    return dict(yaml.safe_load(head),id=p.stem,html=Markup(markdown.markdown(body)))
def chapter_index(book, path):
    """Keep source IDs stable while displaying all entries in reading order."""
    kinds = ('ideas', 'frases', 'acciones')
    entries = [item for kind in kinds for item in book[kind]]
    refs = {i['capitulo'] for i in entries if i.get('capitulo')}
    labels = book.pop('indice_lectura', None)
    if labels:
        assert refs <= labels.keys(), f'{path}: faltan referencias en indice_lectura: {refs - labels.keys()}'
    else:
        def natural(ref):
            return [int(s) if s.isdigit() else s.casefold() for s in re.split(r'(\d+)', ref)]
        labels = dict.fromkeys(sorted(refs, key=natural), '')
    # Navigation follows the reading index. The print reference is a separate
    # lookup, since some editions start again at chapter 1 in every part.
    chapters = {}
    multipart = any(key.startswith('Parte ') for key in labels)
    position = 0
    for key, title in labels.items():
        introductory = key.casefold() in ('introducción','prólogo','prefacio','epílogo')
        if not introductory:
            position += 1
        if key not in refs:
            continue
        printed = re.fullmatch(r'Capítulo (\d+)', key, re.I)
        number = int(printed[1]) if printed and not multipart else position
        heading = key if introductory else f'Capítulo {number}'
        subtitle = title or ('' if printed or introductory else key.rsplit(' · ',1)[-1])
        label = f'{heading} · {subtitle}' if subtitle else heading
        chapters[key] = dict(clave=key, etiqueta=label)
    book['numeracion_continua'] = multipart
    branches = {n:group['titulo'] for group in book['ramas'] for n in group['ideas']}
    rank = {key:n for n,key in enumerate(chapters)}
    book['indice'] = list(chapters.values())
    book['lectura'] = {}
    for kind in kinds:
        items = book[kind]
        book['lectura'][kind] = sorted(range(1, len(items)+1),
            key=lambda n:rank.get(items[n-1].get('capitulo'), len(rank)))
        for n, item in enumerate(items, 1):
            chapter = chapters.get(item.get('capitulo'))
            fields = []
            if chapter:
                if kind == 'ideas':
                    chapter.setdefault('primera', n)
                item['ubicacion'] = chapter['etiqueta']
                fields.append(book.get('referencia'))
            idea = n if kind == 'ideas' else item.get('idea_num')
            if idea in branches:
                item['tema_mapa'] = branches[idea]
            if item.get('pagina'):
                fields.append(f"Pág. {item['pagina']}")
            if any(fields):
                item['detalle_ref'] = ' · '.join(filter(None, fields))

books = {}
reviews = []
for p in sorted(Path('libros').glob('*.md')):
    b = read(p)
    k = b['id']
    assert re.fullmatch('[a-z0-9-]+', k), p
    assert b['titulo'] and b['autor'] and b.get('estado') in [None,*states] and b['categorias'], p
    for field in ('ideas','frases','acciones','capitulos'):
        b[field] = b.get(field) or []
    stars = b.get('valoracion')
    if stars is not None:
        assert type(stars) in (float, int) and 0 <= stars <= 5 and stars*2 == int(stars*2), (
            f'{p}: usa de 0 a 5 estrellas en pasos de 0.5')
    if b.get('progreso') is not None:
        assert 0 <= b['progreso'] <= 100, p
    for field in ['inicio','fin']:
        if b.get(field):
            b[field] = date.fromisoformat(str(b[field])).isoformat()
    if b.get('portada'):
        cover=Path('static/portadas') / b['portada']
        assert cover.is_file(), p
        if cover.suffix.lower()!='.svg':
            with Image.open(cover) as image:
                b['size']=image.size
    for c in b['categorias']:
        if c not in categories:
            categories.append(c)
    for i in b['ideas']:
        assert i['titulo'] and i['explicacion'], p
        i.setdefault('etiquetas',[])
    # Related items share a chapter reference but never inherit a page.
    by_title = {item['titulo']:(n,item) for n,item in enumerate(b['ideas'],1)}
    for item in b['frases'] + b['acciones']:
        related = by_title.get(item.get('relacionada') or item.get('idea'))
        if related:
            n, idea = related
            item['idea_num'] = n
            if not item.get('capitulo') and idea.get('capitulo') and item.get('tipo')!='Cita textual':
                item['capitulo'] = idea['capitulo']
    for f in b['frases']:
        assert f['texto'] and f['tipo'] in ('Paráfrasis','Reflexión','Cita textual'), p
    assert len({a['id'] for a in b['acciones']}) == len(b['acciones']), p
    path = Path(f'mapas/{k}.json')
    b['ramas'] = json.loads(path.read_text()) if path.exists() else ([dict(titulo='Ideas principales', ideas=list(range(1,len(b['ideas'])+1)))] if b['ideas'] else [])
    for branch in b['ramas']:
        assert all(1<=n<=len(b['ideas']) for n in branch['ideas']), path
    assert sorted(n for group in b['ramas'] for n in group['ideas'])==list(range(1,len(b['ideas'])+1)),path
    assert all(re.fullmatch('[a-z0-9-]+',a['id']) for a in b['acciones']),p
    chapter_index(b, p)
    books[k]=b
books=dict(sorted(books.items(),key=lambda x:x[1].get('orden') or 999))
categories.sort()
for p in Path('reviews').glob('*.md'):
    r=read(p)
    if r.get('publicada'):
        r['fecha']=date.fromisoformat(str(r['fecha'])).isoformat()
        books[r['id']]['review']=r
        reviews.append(r)
reviews.sort(key=lambda r:(r['fecha'], books[r['id']].get('orden') or 0),reverse=True)
active=[b for b in books.values() if b.get('estado') in ('Leyendo','Releyendo')]
done=sorted([b for b in books.values() if b.get('estado')=='Terminado'],key=lambda b:b.get('fin') or '',reverse=True)
index = {k:{x:y for x,y in b.items() if x not in ('html','review','lectura')} for k,b in books.items()}
(out/'static/data.js').write_text('const books='+json.dumps(index,ensure_ascii=False,default=str))
versions = {name: format(crc32((out/'static'/name).read_bytes()), '08x')
            for name in ('site.css','site.js','data.js','map.js')}
env.globals.update(versions=versions,nav=nav,books=books,reviews=reviews,active=active,done=done,states=states,categories=categories,
 counts=Counter(c for b in books.values() for c in b['categorias']),
 years=Counter(b['fin'][:4] for b in done if b.get('fin')),
 totals={f:sum(len(b[f]) for b in books.values()) for f in ('ideas','frases','acciones')},
 
 about=Markup(markdown.markdown(Path('sobre-mi.md').read_text())),
 icon=lambda name:Markup(Path('static/icons/'+name+'.svg').read_text().replace('<svg', '<svg aria-hidden="true"')))
def page(route,template,title,b=None):
    folder=out/route
    folder.mkdir(exist_ok=True,parents=True)
    root='../'*len(Path(route).parts) or './'
    html=env.get_template(template+'.html').render(route=route,root=root,title=title,b=b,site=site,
        url=site+'/'+(route+'/' if route else ''))
    (folder/'index.html').write_text(html)
for route,title in nav.items():
    page(route,'ensenanzas' if route in ['frases','practica'] else route or 'inicio',title)
for k,b in books.items():
    page('libros/'+k,'libro',b['titulo'],b)
    if 'review' in b:
        page('reviews/'+k,'review','Reseña de '+b['titulo'],b)
