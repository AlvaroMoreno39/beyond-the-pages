"""Generate the site before running. Test static output under a project prefix."""
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
import threading,shutil
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def test(browser,origin):
    errors=[]
    p=browser.new_page(viewport={'width':1366,'height':940},has_touch=True,permissions=['clipboard-write','clipboard-read'])
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(30000)
    def visit(path=''):
        p.goto(origin+path)
        assert not errors,errors
    visit()
    p.evaluate("localStorage.setItem('btp.journal.v1','prueba')")
    p.click('#shuffle')
    p.click('#theme')
    p.reload()
    assert p.locator('html').get_attribute('data-theme')=='dark'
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
    assert p.locator('.prose .ideas').count()==30
    p.click('#search')
    p.fill('#query','cuidar la red')
    p.locator('#results a').first.click()
    p.wait_for_url('**/cosas-buenas/#idea-7')
    print('Búsqueda OK')
    visit('biblioteca/')
    assert p.is_hidden('#reset')
    p.click('#list')
    assert p.locator('.list .volume').count()==5
    p.click('#grid')
    for key,v in [('category','Bienestar emocional'),('state','Leyendo')]:
        p.select_option('#'+key,v)
        assert p.locator('#shelf a:visible').count()==1,key
        p.click('#reset')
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
    p.select_option('#tag','empatía')
    assert p.locator('article:visible').count()>1
    p.fill('#term','precipitada')
    assert p.locator('article:visible').count()>0
    p.click('#reset')
    p.click('[data-tab=frases]')
    p.select_option('#tag','Escucha')
    p.click('article:visible .copy')
    p.wait_for_selector('text=Copiada')
    p.click('[data-tab=acciones]')
    assert p.locator('article:visible').count()==45
    p.locator('article:visible a').first.click()
    p.wait_for_url('**/#accion-escuchar')
    print('Filtros OK')
    for page in Path('_site/libros').iterdir():
        visit('libros/'+page.name+'/#mapa')
        p.wait_for_selector('.branch')
        expected=30 if page.name=='carnegie' else 24
        assert p.locator('.prose .ideas').count()==expected
        assert p.locator('.prose .frases').count()==12
        assert p.locator('.prose .acciones').count()==9
        assert p.locator('.prose .reference').count()==expected+21
        assert p.locator('.prose .frases a[href^="#idea-"],.prose .acciones a[href^="#idea-"]').count()==21
        for branch in p.locator('.branch').all():
            branch.evaluate('e=>e.click()')
        assert p.locator('.twig:visible').count()==expected
        assert p.evaluate('''() => {
          const a=[...document.querySelectorAll('#tree button')].map(e=>e.getBoundingClientRect())
          return a.every((r,i)=>a.every((s,j)=>i===j||r.right<=s.left||r.left>=s.right||r.top>=s.bottom||r.bottom<=s.top))
        }'''),page
        p.locator('.twig').first.evaluate('e=>e.click()')
        assert p.locator('#info b').count()==1
        for key in ('in','out','fit','center','full'):p.click('#'+key)
        p.wait_for_function('document.fullscreenElement || document.querySelector(".expanded")')
        p.click('#full')
        p.click('#outline')
        p.locator('summary').first.click()
        p.locator('#hierarchy a').first.click()
    print('Mapas OK')
    visit('repaso/?id=carnegie')
    p.click('#timer')
    p.click('#reveal')
    assert p.is_visible('#answer')
    p.click('#next')
    p.select_option('#kind','Frases')
    assert p.locator('#flash h2').is_visible()
    for slug in ['habitos-atomicos','el-cuerpo-habla','la-ley-numero-50','cosas-buenas']:
        p.select_option('#book',slug)
        assert p.is_visible('#reveal')
        assert slug+'/#frase-' in p.locator('#flash a').get_attribute('href')
        p.click('#reveal')
        assert p.is_visible('#answer .example')
    p.select_option('#kind','Enseñanzas')
    assert p.is_visible('#reveal')
    print('Repaso OK')
    for w in (1366,768,375):
        p.set_viewport_size(dict(width=w,height=850))
        for page in Path('_site').rglob('index.html'):
            visit(str(page.relative_to('_site')))
            for theme in ['light','dark']:
                p.evaluate('(t)=>document.documentElement.dataset.theme=t',theme)
                assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(page,w)
            assert not p.locator('textarea,input:not([type=search]),[data-save]').count()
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
    p.locator('summary').first.tap()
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
