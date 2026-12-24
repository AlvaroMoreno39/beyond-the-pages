'use strict'
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)]
const {root,id}=document.body.dataset, library=Object.values(books), params=new URLSearchParams(location.search)
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const url=b=>root+'libros/'+b.id+'/'
const link=(href,text)=>`<a class="source" href="${href}">${esc(text)}</a>`
const reference=item=>[item.ubicacion,item.detalle_ref].filter(Boolean).map(t=>'<small>'+esc(t)+'</small>').join('')
const collect=k=>library.flatMap(b=>b[k].map((item,n)=>({b,item,n,k})))
const ideas=collect('ideas'), quotes=collect('frases'), actions=collect('acciones')
const random=(arr,last)=>{const a=arr.length>1?arr.filter(x=>x!==last):arr;return a[Math.floor(Math.random()*a.length)]}
const pressed=(el,v)=>el.setAttribute('aria-pressed',v)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
// Share CSS timings (in ms). A new gesture always takes priority.
const timing=getComputedStyle(document.documentElement)
const pace=parseFloat(timing.getPropertyValue('--duration'))||380
const revealTime=parseFloat(timing.getPropertyValue('--reveal'))||480
const curve=timing.getPropertyValue('--curve').trim()||'ease-out'
const playing=new Map()
function motion(el,frames,duration=pace,delay=0){
  if(!el||reduced.matches||!el.animate)return
  playing.get(el)?.cancel()
  const run=el.animate(frames,{duration,easing:curve,delay,fill:'backwards'})
  playing.set(el,run)
  run.onfinish=run.oncancel=()=>{if(playing.get(el)===run)playing.delete(el)}
}
reduced.addEventListener('change',()=>{
  if(reduced.matches)for(const run of playing.values())run.cancel()
})
function appear(el,delay=0,from='0 6px'){
  motion(el,[{opacity:.42,translate:from},{opacity:1,translate:'none'}],pace,delay)
}
// Limit the cascade to the first row or two, even in a very large collection.
function showResults(container){
  if(reduced.matches)return
  const limit=narrow.matches?3:6
  let n=0
  for(const item of container.children){
    if(item.hidden)continue
    appear(item,n++*24)
    if(n===limit)break
  }
}
// Interpolate the actual height of variable-length text, then return to auto.
function resizeText(el,update){
  if(reduced.matches||!el.childElementCount)return update()
  const start=el.getBoundingClientRect().height
  playing.get(el)?.cancel()
  update()
  const end=el.getBoundingClientRect().height
  if(Math.abs(end-start)>1)
    motion(el,[{height:start+'px',overflow:'clip'},{height:end+'px',overflow:'clip'}])
}
// Match only the chosen book, never the entire bookshelf.
if(id&&!location.hash&&!reduced.matches){
  const cover=document.querySelector('.lead .cover')
  if(cover)cover.style.viewTransitionName='cover-'+id
}
addEventListener('pageswap',e=>{
  if(!e.viewTransition)return
  const dest=e.activation?.entry?.url
  if(reduced.matches||dest?.includes('#'))return e.viewTransition.skipTransition()
  const card=all('a.volume,a.review').find(a=>a.href===dest)
  const cover=card?.querySelector('.cover')
  if(!cover)return
  cover.style.viewTransitionName='cover-'+card.dataset.book
  e.viewTransition.finished.finally(()=>cover.style.removeProperty('view-transition-name'))
})
function theme(value){
  if(document.documentElement.dataset.theme!==value)document.documentElement.dataset.theme=value
  pressed($('theme'),value==='dark')
}
theme(document.documentElement.dataset.theme||'light')
$('theme').onclick=()=>{
  const value=document.documentElement.dataset.theme==='dark'?'light':'dark'
  theme(value)
  const icon=$('theme').querySelector(value==='dark'?'svg:last-child':'svg:first-child')
  motion(icon,[{rotate:'-32deg',scale:.78,opacity:.65},{rotate:'0deg',scale:1,opacity:1}])
  try{localStorage.setItem('btp.theme',value)}catch{}
}
addEventListener('pageshow',event=>{
  if(!event.persisted)return
  try{theme(localStorage.getItem('btp.theme')||'light')}catch{}
})
const narrow=matchMedia('(max-width:900px)')
function menu(open){
  $('nav').classList.toggle('open',open)
  $('menu').setAttribute('aria-expanded',open)
  if(open)$('nav').querySelector('a').focus({preventScroll:true})
}
$('menu').onclick=()=>{
  const open=!$('nav').classList.contains('open')
  menu(open)
  motion($('menu').querySelector(open?'svg:last-child':'svg:first-child'),[{rotate:'-30deg',opacity:.5},{rotate:'0deg',opacity:1}])
}
narrow.addEventListener('change',()=>menu(false))
for(const event of ['click','focusin'])document.addEventListener(event,e=>{
  if(!e.target.closest('nav,#menu')||event==='click'&&e.target.closest('nav a'))menu(false)
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&$('nav').classList.contains('open')){menu(false);$('menu').focus()}
})
// Keep form values in this history entry only, including after a non-cached Back.
const saved=history.state?.libraryView||{}
// Coalesce bursts of changes to respect WebKit's History API rate limit.
// Filtering itself is synchronous. Flush the last selection before following links.
let saveTimer, pendingUrl
function saveView(){
  clearTimeout(saveTimer)
  saveTimer=null
  history.replaceState({...history.state,libraryView:saved},'',pendingUrl||location.href)
  pendingUrl=null
}
function remember(values,href){
  Object.assign(saved,values)
  if(href)pendingUrl=href
  saveTimer??=setTimeout(saveView,180)
}
document.addEventListener('click',e=>{
  if(saveTimer&&e.target.closest('a[href]'))saveView()
},true)
addEventListener('pagehide',()=>{if(saveTimer)saveView()})
function restore(fields){
  for(const field of fields){
    const value=saved[field.id]
    if(value!=null&&(field.tagName!=='SELECT'||[...field.options].some(o=>o.value===value)))field.value=value
  }
}
function rememberFields(fields){
  remember(Object.fromEntries(fields.map(el=>[el.id,el.value])))
}
const behavior=()=>reduced.matches?'instant':'smooth'
const terms=i=>[i.titulo,i.explicacion,i.texto,i.tema,i.interpretacion,i.ejemplo,i.habito,i.idea,i.accion,i.etiquetas,i.capitulo,i.ubicacion,i.detalle_ref,i.caso].join(' ')
const groups=[['Libros y autores',library.map(b=>[b.titulo,b.autor,url(b),norm([b.titulo,b.autor,...b.categorias,b.isbn].join(' '))])]]
for(const [title,entries] of [['Enseñanzas',ideas],['Frases',quotes],['Aplicaciones prácticas',actions]]){
  groups.push([title,entries.map(({b,item:i,n,k})=>[i.titulo||i.texto||i.habito,b.titulo,url(b)+(k==='ideas'?'#idea-'+(n+1):k==='frases'?'#frase-'+(n+1):'#accion-'+i.id),norm(terms(i)+' '+b.titulo+' '+b.autor)])])
}
function search(){
  const q=norm($('query').value)
  $('results').innerHTML=groups.slice(0,q?4:1).map(([name,items])=>{
    const found=items.filter(a=>a[3].includes(q))
    return found.length?`<small class="eyebrow">${name} · ${found.length}</small>`+found.map(([t,d,u])=>`<a href="${u}">${esc(t)}<small>${esc(d)}</small></a>`).join(''):''
  }).join('')||'No hay coincidencias.'
  $('results').scrollTop=0
}
$('search').onclick=()=>{$('finder').showModal();search();$('query').select()}
$('query').oninput=search
$('query').onkeydown=e=>{
  if(!e.isComposing&&['Enter','ArrowDown'].includes(e.key)){
    e.preventDefault()
    const first=$('results').querySelector('a')
    if(e.key==='Enter')first?.click()
    else first?.focus()
  }
}
$('close').onclick=()=>$('finder').close()
$('results').onclick=e=>{if(e.target.closest('a'))$('finder').close()}
if($('featured')){
  let current=ideas.find(x=>x.b.id==='carnegie'&&x.n===6)||ideas[0]
  function feature(){
    const {b,item:i,n}=current
    $('featured').innerHTML=`<h2>${esc(i.titulo)}</h2><p>${esc(i.explicacion)}</p>`+link(url(b)+'#idea-'+(n+1),b.titulo+' · '+b.autor+' →')
  }
  feature()
  if($('shuffle'))$('shuffle').onclick=()=>{
    current=random(ideas,current)
    resizeText($('featured'),feature)
    for(const child of $('featured').children)appear(child)
  }
}
const matches=(name,value)=>!$(name).value||[value].flat().includes($(name).value)
function count(n){$('count').textContent=n?(n===1?'1 resultado':n+' resultados'):'Sin resultados'}
function bind(name,fn){
  const controls=all('#'+name+' input, #'+name+' select')
  const fields=controls.filter(el=>el.id!=='sort')
  restore(controls)
  function run(){
    $('reset').hidden=!fields.some(el=>el.value)
    fn()
    syncLabels()
  }
  function change(e){
    rememberFields(controls)
    run()
    if(e?.target!==$('term'))showResults($('shelf'))
  }
  $(name).oninput=change
  $('reset').onclick=()=>{
    fields.forEach(el=>el.value='')
    change()
    $('count').focus({preventScroll:true})
  }
  addEventListener('pageshow',()=>{restore(controls);run()})
  run()
  return change
}
// Native pickers keep iOS keyboard and touch behavior. The label can wrap.
const selects=all('.filters select')
for(const field of selects){
  const box=document.createElement('span')
  box.className='picker'
  const label=document.createElement('span')
  label.setAttribute('aria-hidden','true')
  field.before(box)
  box.append(label,field)
}
function syncLabels(){
  for(const field of selects){
    const label=field.selectedOptions[0]?.textContent||field.getAttribute('aria-label')
    const display=field.previousElementSibling
    display.textContent=label
    const context=field.getAttribute('aria-label')
    if(context&&field.selectedIndex>0&&field.closest('#filters,#study')){
      const caption=document.createElement('small')
      caption.textContent=context
      display.prepend(caption)
    }
    field.parentElement.hidden=field.hidden
    field.parentElement.classList.toggle('chosen',field.selectedIndex>0)
  }
}
if($('shelf')){
  $('category').value=params.get('categoria')||''
  const sorters=[()=>0,...['titulo','autor'].map(key=>(a,b)=>a[key].localeCompare(b[key],'es')),(a,b)=>(b.fin||b.inicio||'').localeCompare(a.fin||a.inicio||''),(a,b)=>(b.valoracion??-1)-(a.valoracion??-1)]
  bind('library',()=>{
    let n=0
    for(const b of [...library].sort(sorters[$('sort').selectedIndex])){
      const el=document.querySelector('[data-book="'+b.id+'"]')
      el.hidden=!(matches('category',b.categorias)&&matches('state',b.estado)&&norm(b.titulo+' '+b.autor).includes(norm($('term').value)))
      if(!el.hidden)n++
      $('shelf').append(el)
    }
    count(n)
  })
  function layout(grid){
    $('shelf').classList.toggle('list',!grid)
    pressed($('grid'),grid)
    pressed($('list'),!grid)
  }
  layout(saved.grid!==false)
  for(const key of ['list','grid'])$(key).onclick=()=>{
    if($(key).getAttribute('aria-pressed')==='true')return
    remember({grid:key==='grid'})
    layout(saved.grid)
    showResults($('shelf'))
  }
}
// Derive the available choices from the actual entries on the current tab.
const order=new Intl.Collator('es',{numeric:true,sensitivity:'base'})
function choices(field,options,preferred){
  field.replaceChildren(field.options[0],...options)
  field.value=preferred||''
  if(field.selectedIndex<0)field.selectedIndex=0
  field.disabled=field.options.length===1
  return field.value
}
function chapterKey({b,item}){
  return item.capitulo?b.id+'|'+item.capitulo:''
}
// Keep draft checkboxes separate from the applied filter until confirmation.
function chapterPicker(apply){
  const button=$('chapter'),dialog=$('chapterDialog'),list=$('chapterOptions')
  let selected=[]
  const checked=()=>all('#chapterOptions input:checked').map(el=>el.value)
  function summary(){
    const n=checked().length
    $('clearChapters').disabled=!n
    $('applyChapters').textContent=n?'Aplicar ('+n+')':'Ver todos'
  }
  button.onclick=()=>{
    for(const input of list.querySelectorAll('input'))input.checked=selected.includes(input.value)
    summary()
    dialog.showModal()
    list.scrollTop=0
    list.querySelector(':checked')?.scrollIntoView({block:'nearest'})
  }
  list.onchange=summary
  $('clearChapters').onclick=()=>{
    for(const input of list.querySelectorAll(':checked'))input.checked=false
    summary()
    $('applyChapters').focus({preventScroll:true})
  }
  $('applyChapters').onclick=()=>{
    const draft=checked()
    dialog.close()
    apply(draft)
  }
  $('cancelChapters').onclick=()=>dialog.close()
  dialog.onclick=e=>{
    if(e.target!==dialog)return
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
  }
  function update(book,entries,requested,kind){
    // Accept a single chapter from an older history entry as well as a list.
    const wanted=new Set([requested].flat())
    const inBook=entries.filter(x=>x.b===book)
    const byType=kind?inBook.filter(x=>x.type===kind):[]
    const available=new Set((byType.length?byType:inBook).map(chapterKey))
    const groups=[],titles=[]
    selected=[]
    for(const ch of book?.indice||[]){
      const key=book.id+'|'+ch.clave
      const active=wanted.has(key)
      // Preserve checked chapters across tabs, even if a tab has no matches.
      if(!active&&!available.has(key))continue
      if(active){
        selected.push(key)
        titles.push(ch)
      }
      if(groups.at(-1)?.part!==ch.parte)groups.push({part:ch.parte,rows:[]})
      const note=available.has(key)?'':'<small>Sin coincidencias en esta vista</small>'
      groups.at(-1).rows.push(
        '<label><input type="checkbox" value="'+esc(key)+'"'+(active?' checked':'')+'><span>'+esc(ch.etiqueta)+note+'</span></label>')
    }
    $('chapterBook').textContent=book?.titulo||''
    list.innerHTML=groups.map(({part,rows})=>part?
      '<fieldset><legend>'+esc(part)+'</legend>'+rows.join('')+'</fieldset>':rows.join('')).join('')
    button.hidden=button.disabled=!groups.length
    button.classList.toggle('chosen',!!selected.length)
    const single=titles.length===1?titles[0]:null
    const label=single?single.etiqueta:selected.length?selected.length+' capítulos':'Capítulos'
    const caption=single?.parte?'<small>'+esc(single.parte)+'</small>':''
    button.firstElementChild.innerHTML=caption+esc(label)
    return selected
  }
  return {update,get selected(){return selected}}
}
function selectEntries(entries,values,chapters){
  const available=library.filter(b=>entries.some(x=>x.b===b))
  const cats=[...new Set(available.flatMap(b=>b.categorias))].sort(order.compare)
  const category=choices($('category'),cats.map(t=>new Option(t,t)),values.category)
  const titles=available.filter(b=>!category||b.categorias.includes(category))
  const book=choices($('book'),titles.map(b=>new Option(b.titulo,b.id)),values.book)
  // The chosen category stays in this history entry while chapters take its place.
  $('category').hidden=Boolean(book)
  $('book').options[0].textContent=book&&category?'Volver a '+category:'Todos los libros'
  const scoped=book?[books[book]]:titles
  const selected=new Set(chapters.update(books[book],entries,values.chapter,values.kind))
  let result=entries.filter(x=>scoped.includes(x.b)&&(!selected.size||selected.has(chapterKey(x))))
  if($('tag')){
    const tags=[...new Set(result.flatMap(x=>x.tags))].sort(order.compare)
    const tag=choices($('tag'),tags.map(t=>new Option(t,t)),values.tag)
    if(tag)result=result.filter(x=>x.tags.includes(tag))
  }else{
    const types=['Enseñanzas','Frases'].filter(t=>result.some(x=>x.type===t))
    const kind=choices($('kind'),types.map(t=>new Option(t,t)),values.kind)
    if(kind)result=result.filter(x=>x.type===kind)
  }
  syncLabels()
  return result
}
function readingFilters(source,render){
  const fields=$('term')?[...selects,$('term')]:selects
  const chapters=chapterPicker(chapter=>refresh({...values(),chapter},true))
  const values=()=>({...Object.fromEntries(fields.map(f=>[f.id,f.value])),chapter:chapters.selected})
  function refresh(initial,sourceChanged=false){
    if($('term'))$('term').value=initial.term||''
    const results=selectEntries(source(),initial,chapters)
    $('reset').hidden=!fields.some(f=>f.value)
    if(sourceChanged)remember(values())
    render(results,!sourceChanged,chapters.selected.length)
  }
  refresh({book:params.get('id'),category:params.get('categoria'),tag:params.get('tema'),...saved})
  for(const field of selects)field.onchange=()=>{
    const state=values()
    if(field.id==='book')state.chapter=[]
    if(['category','book'].includes(field.id))state.tag=''
    refresh(state,true)
  }
  if($('term'))$('term').oninput=()=>{
    $('reset').hidden=!fields.some(f=>f.value)
    remember(values())
    render(null,false,chapters.selected.length)
  }
  $('reset').onclick=()=>{
    refresh({},true)
    $('count').focus({preventScroll:true})
  }
  addEventListener('pageshow',e=>{if(e.persisted)refresh(saved)})
  return ()=>refresh({...values(),tag:''},true)
}
if($('filters')){
  const entries=all('[data-from]').map(el=>{
    const {from,kind,n}=el.dataset,b=books[from],item=b[kind][n]
    const tags=item.etiquetas||(item.tema?[item.tema]:b.ideas[item.idea_num-1]?.etiquetas||[])
    return {el,b,kind,item,tags,text:norm([b.titulo,b.autor,b.categorias,terms(item),tags].join(' '))}
  })
  const tabs=all('[data-tab]')
  let tab,filtered
  function select(kind){
    tab=kind
    tabs.forEach(btn=>pressed(btn,btn.dataset.tab===kind))
    const label=({ideas:'Buscar una idea…',frases:'Buscar una frase…',acciones:'Buscar una aplicación…'})[tab]
    $('term').placeholder=label
    $('term').setAttribute('aria-label',label)
  }
  const route=location.pathname.split('/').filter(Boolean).pop()
  select(tabs.find(btn=>btn.dataset.tab===params.get('tipo'))?.dataset.tab||({frases:'frases',practica:'acciones'})[route]||'ideas')
  const run=readingFilters(()=>entries.filter(x=>x.kind===tab),(result,resume,chapterCount)=>{
    if(result)filtered=new Set(result)
    const q=norm($('term').value)
    let n=0
    for(const entry of entries){
      entry.el.hidden=!filtered.has(entry)||!entry.text.includes(q)
      if(!entry.el.hidden)n++
    }
    count(n)
    if(result&&!resume)showResults(document.querySelector('.collection'))
    if(!filtered.size&&chapterCount){
      const label={ideas:'enseñanzas',frases:'frases',acciones:'aplicaciones prácticas'}[tab]
      $('count').textContent=(chapterCount===1?'Este capítulo no tiene ':'Estos capítulos no tienen ')+label+'.'
    }
  })
  for(const btn of tabs)btn.onclick=()=>{
    if(tab===btn.dataset.tab)return
    select(btn.dataset.tab)
    remember({},'?tipo='+tab)
    run()
  }
}
for(const el of all('.copy'))el.onclick=async()=>{
  const block=el.closest('article').querySelector('blockquote')
  const old=el.innerHTML
  const name=el.getAttribute('aria-label')
  try{await navigator.clipboard.writeText(block.textContent);el.textContent='Copiada ✓'}
  catch{getSelection().selectAllChildren(block);el.textContent='Texto seleccionado'}
  el.setAttribute('aria-label',el.textContent)
  el.disabled=true
  appear(el,0,'0 2px')
  setTimeout(()=>{el.innerHTML=old;el.setAttribute('aria-label',name);el.disabled=false},1800)
}
if($('study')){
  let current,deck
  const cards=[...ideas,...quotes].map(x=>({...x,type:x.k==='ideas'?'Enseñanzas':'Frases'}))
  function draw(resume=false){
    const flash=$('flash')
    const a=deck
    $('reveal').setAttribute('aria-expanded',false)
    current=(resume&&a.find(x=>x.b.id===saved.flashBook&&x.k===saved.flashKind&&x.n===saved.flashIndex))||random(a,current)
    if(current)remember({flashBook:current.b.id,flashKind:current.k,flashIndex:current.n})
    $('reveal').hidden=!current
    $('next').hidden=a.length<2
    if(!current){flash.textContent='No hay tarjetas para esta selección.';return}
    const {b,item:i,n}=current
    const original=b.ideas.find(x=>x.titulo===i.relacionada)
    resizeText(flash,()=>{
      flash.innerHTML=`<small class="eyebrow">${esc(i.tipo||'Enseñanza')} · ${esc(b.autor)}</small><h2>${esc(i.titulo||i.texto)}</h2><p id="question">${i.texto?'¿Qué enseñanza relacionas con esta idea?':'¿Cómo aplicarías este principio hoy?'}</p><div hidden id="answer">${esc(i.explicacion||i.interpretacion||original?.explicacion||b.repaso||'')}${i.ejemplo||original?.ejemplo?'<p class="example"><b>Ejemplo</b> '+esc(i.ejemplo||original.ejemplo)+'</p>':''}</div>`+reference(i)+link(url(b)+(i.texto?'#frase-':'#idea-')+(n+1),b.titulo+' →')
    })
    $('reveal').textContent='Mostrar respuesta'
    if(!resume)for(const child of flash.children)if(!child.hidden)appear(child,0,'9px 0')
  }
  readingFilters(()=>cards,(results,resume)=>{
    deck=results
    $('count').textContent=deck.length+(deck.length===1?' tarjeta':' tarjetas')
    draw(resume)
  })
  $('next').onclick=()=>draw()
  $('reveal').onclick=()=>{
    resizeText($('flash'),()=>{
      $('answer').hidden=!$('answer').hidden
      $('question').hidden=!$('answer').hidden
    })
    $('reveal').setAttribute('aria-expanded',!$('answer').hidden)
    $('reveal').textContent=$('answer').hidden?'Mostrar respuesta':'Ver pregunta'
    appear($('answer').hidden?$('question'):$('answer'))
  }
  let interval
  $('timer').onclick=()=>{
    clearInterval(interval)
    const end=Date.now()+300000
    $('timer').textContent='Reiniciar 5 minutos'
    function tick(){
      const n=Math.ceil((end-Date.now())/1000)
      $('clock').textContent=n>0?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'Repaso completado'
      if(n<=0)clearInterval(interval)
    }
    tick();interval=setInterval(tick,1000)
  }
  if(params.get('minutos')==='5')$('timer').click()
}
// Smooth in-page jumps only. Keep native fragment history and Back restoration.
let endJump
document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||reduced.matches)return
  const a=e.target.closest('a[href^="#"]')
  if(!a||!$(a.hash.slice(1)))return
  document.documentElement.classList.add('jump')
  clearTimeout(endJump)
  endJump=setTimeout(()=>document.documentElement.classList.remove('jump'),1100)
})
if(document.querySelector('.toc')){
  const toggle=$('indexToggle'),links=all('.toc a'),aside=toggle.parentNode
  const close=()=>toggle.setAttribute('aria-expanded','false')
  toggle.onclick=()=>{
    if(toggle.getAttribute('aria-expanded')==='true')return close()
    track()
    const top=aside.getBoundingClientRect().top
    if(top+aside.offsetHeight+$('sections').offsetHeight>innerHeight)
      window.scrollBy({top,behavior:'instant'})
    toggle.setAttribute('aria-expanded','true')
  }
  document.addEventListener('click',e=>{if(!toggle.contains(e.target))close()})
  document.addEventListener('focusin',e=>{if(!aside.contains(e.target))close()})
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&toggle.getAttribute('aria-expanded')==='true'){close();toggle.focus()}
  })
  narrow.addEventListener('change',close)
  function track(){
    const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-3
    const threshold=narrow.matches?aside.offsetHeight+100:112
    const active=atEnd?links.at(-1):links.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<=threshold).pop()||links[0]
    if(!active)return
    if(!active.hasAttribute('aria-current')){
      links.forEach(a=>a.removeAttribute('aria-current'))
      active.setAttribute('aria-current','location')
      $('activeSection').textContent=active.textContent
    }
  }
  addEventListener('scroll',track,{passive:true})
  addEventListener('pageshow',track)
  new ResizeObserver(track).observe(document.querySelector('.reader .prose'))
  const target=$(location.hash.slice(1))
  let align=target&&performance.getEntriesByType('navigation')[0]?.type==='navigate'
  if(align){
    const cancel=()=>{align=false}
    for(const event of ['pointerdown','wheel','keydown','hashchange'])
      addEventListener(event,cancel,{once:true,passive:true})
  }
  document.fonts.ready.then(()=>{
    if(align)target.scrollIntoView({behavior:'instant'})
    track()
  })
  track()
}
for(const entry of all('.collection .entry, #featured')){
  entry.addEventListener('click',event=>{
    if(event.target.closest('a,button')||getSelection()?.toString())return
    entry.querySelector('a.source')?.click()
  })
}
