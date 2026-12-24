"""Generate the site before running. Test static output under a project prefix."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from io import BytesIO
from pathlib import Path
import threading,shutil
import yaml
from PIL import Image,ImageStat
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def check_illustration(page):
    """Compare the paper above the cup with the surrounding page during entry and at rest."""
    art=page.locator('.hero img')
    art.evaluate('img=>img.decode()')
    page.evaluate('document.fonts.ready')
    page.evaluate('document.getAnimations().forEach(a=>{a.pause();a.currentTime=20})')
    box=art.bounding_box()
    clip={**box,'width':box['width']+8}
    for phase in ('start','end'):
        if phase=='end':
            page.evaluate('document.getAnimations().forEach(a=>a.finish())')
        with Image.open(BytesIO(page.screenshot(clip=clip))) as frame:
            w,h=frame.size
            paper=frame.getpixel((w-22,h//10))
            outside=frame.getpixel((w-4,h//10))
            assert max(abs(a-b) for a,b in zip(paper,outside))<=2,(phase,paper,outside)
            assert max(ImageStat.Stat(frame).stddev)>15,('Missing illustration',phase)

def test(browser,origin):
    catalog={path.stem:yaml.safe_load(path.read_text().split('---',2)[1])
             for path in Path('libros').glob('*.md')}
    def total(kind):
        return sum(len(b.get(kind) or []) for b in catalog.values())
    errors=[]
    p=browser.new_page(viewport={'width':1366,'height':940},has_touch=True,permissions=['clipboard-write','clipboard-read'])
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(30000)
    def visit(path=''):
        p.goto(origin+path)
        assert not errors,errors
    def checked_chapters():
        return p.locator('#chapterOptions input:checked').evaluate_all('a=>a.map(el=>el.value)')
    def choose_chapters(*keys):
        p.click('#chapter')
        if p.is_enabled('#clearChapters'):
            p.click('#clearChapters')
        for key in keys:
            p.check(f'#chapterOptions input[value="{key}"]')
        p.click('#applyChapters')
        assert sorted(checked_chapters())==sorted(keys)
    def assert_reset():
        assert p.is_hidden('#reset') and not p.locator('dialog[open]').count()
        assert p.locator('#count:focus').count()==1
    visit()
    check_illustration(p)
    p.evaluate("localStorage.setItem('btp.journal.v1','prueba')")
    p.click('#shuffle')
    p.click('#theme')
    p.reload()
    assert p.locator('html').get_attribute('data-theme')=='dark'
    check_illustration(p)
    # Exercise short and tall pages with classic scrollbars enabled.
    for mode in ('dark','light'):
        if mode=='light':
            p.click('#theme')
        positions=[]
        for path in ('biblioteca/','reviews/','ensenanzas/'):
            visit(path)
            icon=p.locator('#theme svg:visible')
            assert icon.count()==1
            assert 'lucide-'+('sun' if mode=='dark' else 'moon') in icon.get_attribute('class')
            positions.append(icon.bounding_box())
        assert all(rect==positions[0] for rect in positions),positions
    p.click('#search')
    p.fill('#query','ESCUCHA con atencion')
    p.locator('#results a').first.click()
    p.wait_for_selector('#idea-7')
    assert p.url.endswith('#idea-7')
    assert p.locator('.prose .ideas').count()==len(catalog['carnegie']['ideas'])
    p.click('#search')
    p.fill('#query','cuidar la red')
    p.locator('#results a').first.click()
    p.wait_for_url('**/cosas-buenas/#idea-7')
    print('Búsqueda OK')
    visit('biblioteca/')
    assert p.is_hidden('#reset')
    p.click('#list')
    assert p.locator('.list .volume').count()==len(catalog)
    p.click('#grid')
    for key,v in [('category','Bienestar emocional'),('state','Leyendo')]:
        p.select_option('#'+key,v)
        assert p.locator('#shelf a:visible').count()==1,key
        p.tap('#reset')
        assert_reset()
    p.fill('#term','habitos')
    p.click('#list')
    p.click('#shelf a:visible')
    p.wait_for_url('**/habitos-atomicos/')
    p.go_back()
    assert p.locator('#term').input_value()=='habitos'
    assert p.locator('.list .volume:visible').count()==1
    assert p.locator('#shelf a:visible').count()==1
    p.click('#reset')
    for i in range(5):p.select_option('#sort',index=i)
    visit('ensenanzas/')
    assert p.locator('article:visible').count()==total('ideas')
    p.select_option('#tag','empatía')
    assert p.locator('article:visible').count()>1
    p.fill('#term','culpa')
    assert p.is_visible('#carnegie-idea-1')
    assert p.locator('#carnegie-idea-1 .source').get_attribute('href').endswith('libros/carnegie/#idea-1')
    p.click('#reset')
    p.click('[data-tab=frases]')
    assert p.locator('article:visible').count()==total('frases')
    p.select_option('#tag','Escucha')
    p.click('article:visible .copy')
    p.wait_for_selector('text=Copiada')
    p.click('[data-tab=acciones]')
    assert p.locator('article:visible').count()==total('acciones')
    p.locator('#carnegie-accion-escuchar a').click()
    p.wait_for_url('**/#accion-escuchar')
    visit('ensenanzas/')
    p.select_option('#category','Comunicación')
    assert p.locator('#book option').count()==1+sum('Comunicación' in b['categorias'] for b in catalog.values())
    assert p.is_disabled('#chapter')
    p.select_option('#book','carnegie')
    choose_chapters('carnegie|Parte II · Capítulo 4')
    assert p.input_value('#book')=='carnegie'
    assert p.is_hidden('#category')
    assert p.inner_text('#chapter small')=='Parte II'
    assert p.is_visible('#carnegie-idea-7')
    assert p.locator('article:visible').count()==1
    p.click('[data-tab=frases]')
    p.click('#carnegie-frase-1 .source')
    p.wait_for_url('**/#frase-1')
    p.go_back()
    assert checked_chapters()==['carnegie|Parte II · Capítulo 4']
    assert p.is_hidden('#category') and p.input_value('#category')=='Comunicación'
    p.click('[data-tab=acciones]')
    assert p.is_visible('#carnegie-accion-escuchar')
    p.click('#reset')
    assert p.locator('article:visible').count()==total('acciones')
    # Identical reading order across views. Original IDs survive the sort.
    for slug,book in catalog.items():
        labels=book.get('indice_lectura')
        if not labels:
            continue
        expected={key:' · '.join(filter(None,[key.split(' · ')[-1],title])) for key,title in labels.items()}
        for route in ['ensenanzas/','repaso/']:
            visit(route+'?id='+slug)
            options=p.locator('#chapterOptions label')
            keys=[key for key in labels if route=='repaso/' or any(i.get('capitulo')==key for i in book['ideas'])]
            assert options.all_text_contents()==[expected[k] for k in keys],slug
            assert p.locator('#chapterOptions input').evaluate_all('a=>a.map(o=>o.value)')==[slug+'|'+key for key in keys]
            groups=list(dict.fromkeys(k.split(' · ')[0] for k in keys if ' · ' in k))
            assert p.locator('#chapterOptions legend').all_text_contents()==groups
            assert p.is_hidden('#category') and not p.locator('#branch').count()
    def filter_positions():
        return p.locator('.filters .picker:visible').evaluate_all('''fields=>fields.map(field=>{
            const {x,y,width}=field.getBoundingClientRect()
            return [field.id==='chapter'?'category':field.querySelector('select').id,x,y+scrollY,width]
        })''')
    for route in ['ensenanzas/','repaso/']:
        visit(route)
        p.evaluate('document.fonts.ready')
        positions=filter_positions()
        assert p.is_hidden('#chapter') and p.is_disabled('#chapter')
        p.select_option('#category','Productividad y hábitos')
        assert p.locator('#book option').count()==2
        assert p.input_value('#book')=='' and p.is_hidden('#chapter')
        p.select_option('#book','habitos-atomicos')
        assert filter_positions()==positions
        choose_chapters('habitos-atomicos|Capítulo 2')
        p.select_option('#book','')
        assert filter_positions()==positions
        assert p.is_hidden('#chapter') and not checked_chapters()
        p.select_option('#book','habitos-atomicos')
        choose_chapters('habitos-atomicos|Capítulo 2')
        assert p.is_hidden('#category') and p.is_visible('#chapter')
        p.select_option('#book','')
        assert p.is_visible('#category') and p.input_value('#category')=='Productividad y hábitos'
        assert p.is_hidden('#chapter')
        p.select_option('#category','Comunicación')
        p.select_option('#book','carnegie')
        choose_chapters('carnegie|Parte II · Capítulo 4')
        assert filter_positions()==positions
        p.select_option('#book','el-cuerpo-habla')
        assert not checked_chapters() and p.is_hidden('#category')
        p.click('#reset')
        assert p.is_visible('#category') and not p.input_value('#category')
        assert not p.input_value('#book') and p.is_hidden('#chapter')
        assert_reset()
        desktop=p.viewport_size
        p.set_viewport_size(dict(width=375,height=812))
        mobile=filter_positions()
        p.select_option('#book','carnegie')
        assert filter_positions()==mobile
        p.select_option('#book','')
        assert filter_positions()==mobile
        p.set_viewport_size(desktop)
    visit('ensenanzas/?id=habitos-atomicos')
    choose_chapters('habitos-atomicos|Capítulo 13')
    assert p.locator('article:visible').count()==2
    for n in (5,17):
        assert p.is_visible('#habitos-atomicos-idea-'+str(n))
    visit('ensenanzas/?id=carnegie')
    for part,num in [('I',1),('II',4),('III',10),('IV',22),('VI',33)]:
        key='carnegie|Parte '+part+' · Capítulo 1'
        choose_chapters(key)
        assert p.locator('article:visible').count()==1
        assert p.is_visible('#carnegie-idea-'+str(num))
    choose_chapters('carnegie|Parte III · Capítulo 12')
    p.click('[data-tab=frases]')
    assert checked_chapters()==['carnegie|Parte III · Capítulo 12']
    assert p.locator('article:visible').count()==0
    p.click('[data-tab=ideas]')
    assert p.is_visible('#carnegie-idea-21')
    p.select_option('#book','habitos-atomicos')
    assert not checked_chapters()
    assert p.locator('article:visible').first.get_attribute('id')=='habitos-atomicos-idea-2'
    # Two distinct chapters with the same number. Cancel leaves the applied set intact.
    pair=['carnegie|Parte I · Capítulo 1','carnegie|Parte II · Capítulo 1']
    visit('ensenanzas/?id=carnegie')
    choose_chapters(*pair)
    assert p.inner_text('#chapter')=='2 capítulos'
    assert p.locator('article:visible').evaluate_all('a=>a.map(e=>e.id)')==['carnegie-idea-1','carnegie-idea-4']
    p.click('#chapter')
    p.click('#clearChapters')
    p.keyboard.press('Escape')
    assert not p.locator('#chapterDialog').evaluate('el=>el.open')
    assert p.locator('article:visible').count()==2
    p.wait_for_selector('#chapterDialog',state='hidden',timeout=2000)
    p.click('#chapter')
    assert checked_chapters()==pair
    p.click('#cancelChapters')
    p.click('#carnegie-idea-4 a.source')
    p.wait_for_url('**/#idea-4')
    p.go_back()
    assert checked_chapters()==pair and p.locator('article:visible').count()==2
    p.click('[data-tab=frases]')
    assert checked_chapters()==pair and p.is_visible('#carnegie-frase-5')
    p.click('[data-tab=ideas]')
    choose_chapters()
    assert p.locator('article:visible').count()==len(catalog['carnegie']['ideas'])
    for route in ['ensenanzas/','repaso/']:
        visit(route+'?id=habitos-atomicos')
        if route=='repaso/':
            p.select_option('#kind','Enseñanzas')
        choose_chapters('habitos-atomicos|Capítulo 2','habitos-atomicos|Capítulo 13')
        assert p.inner_text('#count').split()[0]=='3'
        p.select_option('#book','carnegie')
        assert not checked_chapters()
        assert 'Introducción' not in p.locator('#chapterOptions label').all_text_contents()
        choose_chapters(*pair)
        p.tap('#reset')
        assert_reset()
        assert not checked_chapters() and p.is_hidden('#chapter') and not p.input_value('#book')
    print('Filtros OK')
    visit('reviews/')
    for card in p.locator('a.review').all():
        href=card.get_attribute('href')
        slug=href.rstrip('/').split('/')[-1]
        book=catalog[slug]
        stars=card.locator('.stars')
        score=book.get('valoracion')
        assert stars.count()==int(score is not None)
        if score is not None:
            assert stars.get_attribute('aria-label')==f'{score:g} de 5 estrellas'.replace('.',',')
            assert stars.locator('svg').count()==5
            assert stars.locator('.filled:not(.half)').count()==int(score)
            assert stars.locator('.half').count()==int(score%1!=0)
            assert not card.locator('.favorite').count()
    for review in Path('_site/reviews').glob('*/index.html'):
        visit('reviews/'+review.parent.name+'/')
        assert p.locator('h1').inner_text()==catalog[review.parent.name]['titulo']
        assert p.locator('.review-page .btn').get_attribute('href').endswith('libros/'+review.parent.name+'/')
    print('Reseñas OK')
    for page in Path('_site/libros').iterdir():
        visit('libros/'+page.name+'/#mapa')
        book=catalog[page.name]
        for kind in ('ideas','frases','acciones'):
            assert p.locator('.prose .'+kind).count()==len(book.get(kind) or []),(page,kind)
        titles={idea['titulo']:n for n,idea in enumerate(book.get('ideas') or [],1)}
        expected=len(book.get('ideas') or [])
        for kind,key in [('frases','relacionada'),('acciones','idea')]:
            for n,item in enumerate(book.get(kind) or [],1):
                if not item.get(key):
                    continue
                target=titles[item[key]]
                name='frase-'+str(n) if kind=='frases' else 'accion-'+item['id']
                assert p.locator('#'+name+' a.source').get_attribute('href')=='#idea-'+str(target)
        if not expected:
            continue
        p.wait_for_selector('.branch')
        for branch in p.locator('.branch').all():
            branch.evaluate('e=>e.click()')
        assert p.locator('.twig:visible').count()==expected
        assert p.evaluate('''() => {
          const a=[...document.querySelectorAll('#tree button,#tree .twig')].map(e=>e.getBoundingClientRect())
          return a.every((r,i)=>a.every((s,j)=>i===j||r.right<=s.left||r.left>=s.right||r.top>=s.bottom||r.bottom<=s.top))
        }'''),page
        for name in ['read-idea','read-quote']:
            anchors=lambda scope:p.locator(scope+' .'+name).evaluate_all('els=>els.map(e=>e.hash)')
            assert anchors('#tree')==anchors('#hierarchy')
        leaf=p.locator('.twig .read-idea').first
        leaf.focus()
        assert p.locator('#info .source').get_attribute('href')==leaf.get_attribute('href')
        leaf.press('Enter')
        p.wait_for_url('**/'+leaf.get_attribute('href'))
        p.go_back()
        for key in ('in','out','fit','center','full'):p.click('#'+key)
        p.wait_for_function('document.fullscreenElement || document.querySelector(".expanded")')
        quote=p.locator('.twig .read-quote').first
        if quote.count():
            target=quote.get_attribute('href')
            quote.focus()
            quote.press('Enter')
            p.wait_for_url('**/'+target)
            assert not p.evaluate('document.fullscreenElement || document.querySelector(".expanded")')
            assert not p.locator(target).evaluate('el=>!!el.closest("[inert]")')
            p.go_back()
        else:
            p.click('#full')
        p.click('#outline')
        p.locator('#hierarchy summary').first.click()
        p.locator('#hierarchy a').first.click()
    print('Mapas OK')
    visit('repaso/?id=carnegie')
    p.click('#timer')
    p.click('#reveal')
    assert p.is_visible('#answer')
    p.click('#next')
    p.select_option('#kind','Frases')
    assert p.locator('#flash h2').is_visible()
    for slug in ['habitos-atomicos','el-cuerpo-habla','la-ley-numero-50','cosas-buenas','si-lo-crees-lo-creas']:
        p.select_option('#book',slug)
        assert p.is_visible('#reveal')
        assert slug+'/#frase-' in p.locator('#flash a').get_attribute('href')
        p.click('#reveal')
        assert p.is_visible('#answer .example')
    p.select_option('#kind','Enseñanzas')
    assert p.is_visible('#reveal')
    p.click('#reset')
    p.select_option('#book','habitos-atomicos')
    choose_chapters('habitos-atomicos|Capítulo 13')
    p.select_option('#kind','Frases')
    assert 'Capítulo 13' in p.inner_text('#flash')
    assert 'habitos-atomicos/#frase-' in p.locator('#flash a').get_attribute('href')
    p.click('#reset')
    assert p.inner_text('#count')==str(total('ideas')+total('frases'))+' tarjetas'
    # Rapid changes must settle at the natural height, including with reduced motion.
    for preference in ('no-preference','reduce'):
        p.emulate_media(reduced_motion=preference)
        visit('repaso/?id=habitos-atomicos')
        moving=p.evaluate('''() => {
            for(let i=0;i<4;i++){
                document.querySelector('#reveal').click()
                document.querySelector('#next').click()
            }
            document.querySelector('#reveal').click()
            return document.querySelector('#flash').getAnimations({subtree:true}).length
        }''')
        assert bool(moving)==(preference=='no-preference')
        p.wait_for_function("!document.querySelector('#flash').getAnimations({subtree:true}).length")
        assert p.is_visible('#answer') and p.locator('#flash').evaluate('el=>el.scrollHeight<=el.clientHeight+1')
    p.emulate_media(reduced_motion='no-preference')
    print('Repaso OK')
    for w in (1366,768,375):
        p.set_viewport_size(dict(width=w,height=850))
        for page in Path('_site').rglob('index.html'):
            visit(str(page.relative_to('_site')))
            for theme in ['light','dark']:
                p.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(page,w)
            assert not p.locator('textarea,input:not([type=search]):not(#chapterOptions input[type=checkbox]),[data-save]').count()
        print(w,'OK',flush=True)
    visit()
    p.tap('#menu')
    p.tap('nav a:has-text("Biblioteca")')
    p.locator('#shelf a').first.tap()
    p.tap('#indexToggle')
    p.tap('.toc a[href="#mapa"]')
    p.wait_for_function("document.getElementById('activeSection').textContent==='Mapa mental'")
    p.tap("#indexToggle")
    assert p.locator("#activeSection").text_content()=="Mapa mental"
    p.keyboard.press("Escape")
    p.locator('#hierarchy summary').first.tap()
    p.tap('#graph')
    p.locator('.branch').first.tap()
    assert p.locator('.twig:visible').count()
    assert p.evaluate("localStorage.getItem('btp.journal.v1')")=='prueba'
    assert not errors,errors

if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(executable_path=shutil.which('chromium'),ignore_default_args=['--hide-scrollbars'])
            test(browser,'http://127.0.0.1:%s/_site/'%server.server_port)
            browser.close()
    finally:server.shutdown()
