"""Integration test against a disposable subdirectory, with an extra book and review."""
import os, shutil, tempfile, subprocess, sys, threading
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def test(browser,origin):
    errors=[]
    p=browser.new_page(has_touch=True,viewport={'width':1366,'height':940},permissions=['clipboard-write','clipboard-read'])
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('response',lambda r: errors.append(r.url) if r.status>=400 else None)
    p.set_default_timeout(30000)
    def visit(path=''):
        p.goto(origin+path)
        assert not errors,errors
    visit()
    p.click('#shuffle')
    p.click('#theme')
    p.reload()
    assert p.locator('html').get_attribute('data-theme')=='dark'
    p.click('#theme')
    p.click('#search')
    p.fill('#query','escucha con atencion')
    p.locator('#results a').first.click()
    p.wait_for_selector('#idea-7[open]')
    p.fill('textarea[data-save="carnegie.notas"]','Nota de prueba')
    p.click('#tree li button')
    p.click('#tree li li button')
    assert 'crítica' in p.inner_text('#info')
    p.click('#in')
    assert p.inner_text('#zoom')=='120 %'
    p.click('#out')
    p.click('#full')
    p.wait_for_function('document.fullscreenElement || document.querySelector(".expanded")')
    p.click('#full')
    visit('biblioteca/')
    p.click('#list')
    assert p.get_attribute('#shelf','class')=='cards'
    p.click('#grid')
    for key,v in [('category','Ficción'),('author','Autor de prueba'),('rating','8'),('year','2022'),('lang','Español'),('state','Terminado')]:
        p.select_option('#'+key,v)
        assert p.locator('#shelf article:visible').count()==1,key
        p.select_option('#'+key,'')
    p.check('#fav')
    assert p.locator('#shelf article:visible').count()==1
    p.uncheck('#fav')
    for i in range(4):p.select_option('#sort',index=i)
    visit('ensenanzas/')
    p.select_option('#tag','empatía')
    assert p.locator('article:visible').count()>1
    p.fill('#term','crítica')
    assert p.locator('article:visible').count()==1
    visit('frases/')
    p.select_option('#tag','Escucha')
    p.click('article:visible .copy')
    p.wait_for_selector('text=Copiada')
    visit('practica/')
    p.locator('[data-save]').first.select_option('En práctica')
    with p.expect_download() as downloading:p.click('#export')
    path=downloading.value.path()
    p.locator('[data-save]').first.select_option('Interiorizado')
    p.once('dialog',lambda dialog:dialog.accept())
    with p.expect_navigation():p.set_input_files('#file',path)
    assert p.locator('[data-save]').first.input_value()=='En práctica'
    visit('estadisticas/')
    assert p.locator('#stats div.panel').last.inner_text().endswith('1')
    visit('reviews/')
    p.click('text=Leer reseña')
    p.wait_for_selector('text=Recomendación final')
    visit('repaso/')
    p.click('#timer')
    p.click('#reveal')
    p.click('#next')
    p.select_option('#kind','Frases')
    p.select_option('#book',index=1)
    assert p.locator('#flash h3').is_visible()
    for w in (1366,768,375):
        p.set_viewport_size(dict(width=w,height=850))
        for page in Path('demo').rglob('index.html'):
            visit(str(page.relative_to('demo')))
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(page,w)
        print(w,'OK',flush=True)
    visit()
    p.click('#menu')
    p.click('nav a:has-text("Mapas mentales")')
    p.click('text=Explorar mapa')
    p.locator('#tree li button').first.tap()
    assert not errors,errors

if __name__=='__main__':
    base=Path.cwd()
    with tempfile.TemporaryDirectory(dir=base) as d:
        for folder in ('static','templates','libros','mapas','reviews'):
            shutil.copytree(folder,Path(d)/folder)
        for file in ('config.yml','sobre-mi.md'):
            shutil.copy(file,d)
        try:
            os.chdir(d)
            Path('libros/test.md').write_text("""---
titulo: Prueba
autor: Autor de prueba
estado: Terminado
categorias: [Ficción]
fin: 2022-01-01
idioma: Español
favorito: true
valoracion: 8
progreso: 100
---
Prueba""")
            Path('reviews/test.md').write_text((base/'plantillas/review.md').read_text().replace('false','true').replace('fecha:','fecha: 2022-01-02'))
            for script in ('build.py','check.py'):
                subprocess.run([sys.executable,base/script],check=True)
            Path('_site').rename('demo')
            server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
            threading.Thread(target=server.serve_forever,daemon=True).start()
            with sync_playwright() as pw:
                browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
                test(browser,'http://127.0.0.1:%s/demo/'%server.server_port)
                browser.close()
            server.shutdown()
        finally:os.chdir(base)
