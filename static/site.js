'use strict'
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)]
const {root,id}=document.body.dataset, library=Object.values(books), params=new URLSearchParams(location.search)
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const url=b=>root+'libros/'+b.id+'/'
const link=(href,text)=>`<a class="source" href="${href}">${esc(text)}</a>`
const collect=k=>library.flatMap(b=>b[k].map((item,n)=>({b,item,n,k})))
const ideas=collect('ideas'), quotes=collect('frases'), actions=collect('acciones')
const random=(arr,last)=>{const a=arr.length>1?arr.filter(x=>x!==last):arr;return a[Math.floor(Math.random()*a.length)]}
const pressed=(el,v)=>el.setAttribute('aria-pressed',v)
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function appear(el){
  if(!reduced.matches)el.animate([{opacity:.25,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:210})
}
$('theme').onclick=()=>{
  const d=document.documentElement.dataset
  d.theme=d.theme==='dark'?'light':'dark'
  try{localStorage.setItem('btp.theme',d.theme)}catch{}
}
function menu(open){
  $('nav').classList.toggle('open',open)
  $('menu').setAttribute('aria-expanded',open)
  if(open)$('nav').querySelector('a').focus()
}
$('menu').onclick=()=>menu(!$('nav').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('nav,#menu'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('nav').classList.contains('open')){menu(false);$('menu').focus()}})
const terms=i=>[i.titulo,i.explicacion,i.texto,i.tema,i.interpretacion,i.ejemplo,i.habito,i.idea,i.accion,i.etiquetas,i.capitulo].join(' ')
const groups=[['Libros y autores',library.map(b=>[b.titulo,b.autor,url(b),norm([b.titulo,b.autor,...b.categorias,b.isbn].join(' '))])]]
for(const [title,entries] of [['Enseñanzas',ideas],['Frases',quotes],['Aplicaciones prácticas',actions]]){
  groups.push([title,entries.map(({b,item:i,n,k})=>[i.titulo||i.texto||i.habito,b.titulo,url(b)+(k==='ideas'?'#idea-'+(n+1):k==='frases'?'#frase-'+(n+1):'#accion-'+i.id),norm(terms(i))])])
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
$('close').onclick=()=>$('finder').close()
$('results').onclick=e=>{if(e.target.closest('a'))$('finder').close()}
if($('featured')){
  let current=ideas.find(x=>x.b.id==='carnegie'&&x.n===6)||ideas[0]
  function feature(){
    const {b,item:i,n}=current
    $('featured').innerHTML=`<h2>${esc(i.titulo)}</h2><p>${esc(i.explicacion)}</p>`+link(url(b)+'#idea-'+(n+1),b.titulo+' · '+b.autor+' →')
    appear($('featured'))
  }
  feature()
  if($('shuffle'))$('shuffle').onclick=()=>{current=random(ideas,current);feature()}
}
const matches=(name,value)=>!$(name).value||[value].flat().includes($(name).value)
function count(n){$('count').textContent=n?(n===1?'1 resultado':n+' resultados'):'Sin resultados'}
function bind(name,fn){
  const fields=all('#'+name+' input, #'+name+' select').filter(el=>el.id!=='sort')
  function run(){
    $('reset').hidden=!fields.some(el=>el.value)
    fn()
  }
  $(name).oninput=run
  $('reset').onclick=()=>{fields.forEach(el=>el.value='');run()}
  run()
  return run
}
if($('shelf')){
  $('category').value=params.get('categoria')||''
  const sorters=[()=>0,...['titulo','autor'].map(key=>(a,b)=>a[key].localeCompare(b[key],'es')),(a,b)=>(b.fin||b.inicio||'').localeCompare(a.fin||a.inicio||''),(a,b)=>(b.valoracion||0)-(a.valoracion||0)]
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
  layout(true)
  for(const key of ['list','grid'])$(key).onclick=()=>layout(key==='grid')
}
if($('filters')){
  const entries=all('[data-from]').map(el=>{
    const {from,kind,n}=el.dataset,b=books[from],i=b[kind][n]
    return {el,b,kind,tags:i.etiquetas||[i.tema].filter(Boolean),text:norm([b.titulo,b.autor,b.categorias,terms(i)].join(' '))}
  })
  const tabs=all('[data-tab]')
  let tab
  function select(kind){
    tab=kind
    tabs.forEach(btn=>pressed(btn,btn.dataset.tab===kind))
    const tags=new Set(entries.filter(x=>x.kind===tab).flatMap(x=>x.tags))
    $('tag').replaceChildren(new Option('Tema',''),...[...tags].sort().map(t=>new Option(t,t)))
    $('tag').hidden=!tags.size
    $('term').placeholder=({ideas:'Buscar una idea…',frases:'Buscar una frase…',acciones:'Buscar una aplicación…'})[tab]
  }
  const route=location.pathname.split('/').filter(Boolean).pop()
  select(tabs.find(btn=>btn.dataset.tab===params.get('tipo'))?.dataset.tab||({frases:'frases',practica:'acciones'})[route]||'ideas')
  if(params.has('tema'))$('tag').value=params.get('tema')
  const run=bind('filters',()=>{
    let n=0
    for(const {el,b,kind,tags,text} of entries){
      el.hidden=!(tab===kind&&matches('category',b.categorias)&&matches('book',b.id)&&matches('tag',tags)&&text.includes(norm($('term').value)))
      if(!el.hidden)n++
    }
    count(n)
  })
  for(const btn of tabs)btn.onclick=()=>{
    select(btn.dataset.tab)
    history.replaceState(null,'','?tipo='+tab)
    run()
    appear(document.querySelector('.collection'))
  }
}
for(const el of all('.copy'))el.onclick=async()=>{
  const block=el.closest('article').querySelector('blockquote')
  const old=el.innerHTML
  try{await navigator.clipboard.writeText(block.textContent);el.textContent='Copiada ✓'}
  catch{getSelection().selectAllChildren(block);el.textContent='Texto seleccionado'}
  el.disabled=true
  setTimeout(()=>{el.innerHTML=old;el.disabled=false},1800)
}
if($('study')){
  let current
  if(books[params.get('id')])$('book').value=params.get('id')
  function draw(){
    const a=[$('kind').value==='Frases'?[]:ideas,$('kind').value==='Enseñanzas'?[]:quotes].flat().filter(({b})=>matches('book',b.id)&&matches('category',b.categorias))
    current=random(a,current)
    $('reveal').hidden=!current
    $('next').hidden=a.length<2
    if(!current){$('flash').textContent='No hay tarjetas para esta selección.';return}
    const {b,item:i,n}=current
    const original=b.ideas.find(x=>x.titulo===i.relacionada)
    $('flash').innerHTML=`<small class="eyebrow">${esc(i.tipo||'Enseñanza')} · ${esc(b.autor)}</small><h2>${esc(i.titulo||i.texto)}</h2><p id="question">${i.texto?'¿Qué enseñanza relacionas con esta idea?':'¿Cómo aplicarías este principio hoy?'}</p><div hidden id="answer">${esc(i.explicacion||i.interpretacion||original?.explicacion||b.repaso||'')}${i.ejemplo||original?.ejemplo?'<p class="example"><b>Ejemplo</b> '+esc(i.ejemplo||original.ejemplo)+'</p>':''}</div>`+link(url(b)+(i.texto?'#frase-':'#idea-')+(n+1),b.titulo+' →')
    $('reveal').textContent='Mostrar respuesta'
    appear($('flash'))
  }
  draw()
  $('next').onclick=draw
  all('#study select').forEach(el=>el.onchange=draw)
  $('reveal').onclick=()=>{
    $('answer').hidden=!$('answer').hidden
    $('question').hidden=!$('answer').hidden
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
if(document.querySelector('.toc')){
  const links=all('.toc a')
  function track(){
    const active=links.filter(a=>$(a.hash.slice(1)).getBoundingClientRect().top<=135).pop()||links[0]
    if(!active||active.hasAttribute('aria-current'))return
    links.forEach(a=>a.removeAttribute('aria-current'))
    active.setAttribute('aria-current','location')
    if(innerWidth<901)active.parentElement.scrollLeft=active.offsetLeft-16
  }
  addEventListener('scroll',track,{passive:true})
  track()
}
