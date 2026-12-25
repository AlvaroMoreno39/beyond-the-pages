"""Reproduce the responsive checks with an optional directory for screenshots."""
from functools import partial
from pathlib import Path
from tempfile import TemporaryDirectory
import json
import shutil
import subprocess
import sys
import threading

from playwright.sync_api import sync_playwright
from test_browser import Quiet, ThreadingHTTPServer

SIZES = [(320,650),(375,812),(393,852),(430,932),(768,1024),
         (1024,768),(1440,950),(1920,1080)]
probe="""() => {
const fail=[],W=document.documentElement.clientWidth,rect=e=>e.getBoundingClientRect()
if(document.documentElement.scrollWidth>W+1)fail.push(['scroll',document.documentElement.scrollWidth])
for(const el of document.querySelectorAll('button,.btn,.bar,.toc a,select,.volume,.entry,.picker,summary,.lead,.jacket,.tabs button,h1,.hero img,.stats,.reading,footer a')){
 if(!el.offsetWidth||el.closest('#tree'))continue
 let r=rect(el),name=el.id||el.className||el.tagName
 if(el.matches('button,select,.btn,.toc a,summary,footer a')&&(r.width<43.95||r.height<43.95))fail.push([name,r.width,r.height])
 if(!el.closest('.toc')&&(r.left<-1||r.right>W+1))fail.push(['outside',name,r.left,r.right,W])
 if(el.scrollWidth>el.clientWidth+2&&!el.matches('select'))fail.push(['overflow',name,el.innerText.slice(0,40),el.clientWidth,el.scrollWidth])
}
for(const author of document.querySelectorAll('.caption .author')){
 if(!author.offsetWidth)continue
 const title=author.previousElementSibling
 const gap=rect(author).top-rect(title).bottom
 if(gap<0||gap>10)fail.push(['title-author gap',author.textContent,gap])
}
for(const a of document.querySelectorAll('.bar,.filters,.row,.tools,.buttons,.shelf,.tabs,.stats,.lead,.collection')){
 const kids=Array.from(a.children).filter(el=>el.offsetWidth&&el.id!=='nav').map(rect)
 for(let i=0;i<kids.length;i++)for(let j=i+1;j<kids.length;j++){
  const r=kids[i],s=kids[j]
  if(Math.min(r.right,s.right)-Math.max(r.left,s.left)>1&&Math.min(r.bottom,s.bottom)-Math.max(r.top,s.top)>1)fail.push(['overlap',a.className,i,j])
 }
}
return fail
}"""


def stress_site(tmp):
    # Compile a separate catalogue so no fixture can reach the Pages artifact.
    for folder in ('static','templates'):
        shutil.copytree(folder,tmp/folder)
    for name in ('build.py','sobre-mi.md'):
        shutil.copy(name,tmp)
    for folder in ('libros','reviews'):
        (tmp/folder).mkdir()
    for i in range(11):
        book = dict(titulo='Título largo '+('lectura '*10+'a'*64 if i==0 else str(i)),
                    autor='Autora de prueba',categorias=['Tema '+str(k) for k in range(8)],
                    ideas=[dict(titulo='Idea extensa '*9,explicacion='Contenido de prueba.')])
        (tmp/f'libros/test-{i}.md').write_text('---\n'+json.dumps(book)+'\n---\nResumen')
    (tmp/'reviews/test-0.md').write_text(
        '---\npublicada: true\nfecha: 2025-01-01\nintro: Prueba\n---\n## Reseña\nTexto')
    subprocess.run([sys.executable,'build.py'],cwd=tmp,check=True)
    return tmp/'_site'


def audit(browser, directory, fixture=False, output=None):
    errors=[]
    with ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(directory))) as server:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        page=browser.new_page(has_touch=True,reduced_motion='reduce')
        page.on('pageerror',lambda error: errors.append(str(error)))
        base=f'http://127.0.0.1:{server.server_port}/'
        routes=['','reviews/','reviews/test-0/','biblioteca/','libros/test-0/'] if fixture else [
            p.relative_to(directory).as_posix() for p in directory.rglob('index.html')]
        for w,h in SIZES:
            page.set_viewport_size(dict(width=w,height=h))
            for route in routes:
                page.goto(base+route)
                page.evaluate('document.fonts.ready')
                if fixture and route=='biblioteca/':
                    for n in (1,2,7,11):
                        page.evaluate('(n)=>document.querySelectorAll(".volume").forEach((el,i)=>el.hidden=i>=n)',n)
                        assert not page.evaluate(probe),(route,w,n)
                if fixture and route.startswith('libros/'):
                    page.click('#graph')
                    page.locator('.branch').first.click()
                    assert page.locator('.twig:visible').count()
                for theme in ('light','dark'):
                    page.evaluate('(theme)=>document.documentElement.dataset.theme=theme',theme)
                    defects=page.evaluate(probe)
                    assert not defects and not errors,(w,route,theme,defects,errors)
                    if output:
                        label=route.replace('index.html','').strip('/').replace('/','-') or 'inicio'
                        page.screenshot(path=output/f'{w}-{theme}-{label}.jpg',quality=84)
            print(w,'OK',flush=True)
        page.close()
        server.shutdown()


if __name__=='__main__':
    with sync_playwright() as pw, TemporaryDirectory() as tmp:
        browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
        if '--stress-only' not in sys.argv:
            folder=Path(tmp).parent/'btp-capturas' if '--screenshots' in sys.argv else None
            if folder:
                folder.mkdir(exist_ok=True)
                print(folder)
            audit(browser,Path('_site'),output=folder)
        audit(browser,stress_site(Path(tmp)),fixture=True)
        browser.close()
