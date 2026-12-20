'use strict'
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)]
const {root,id}=document.body.dataset, library=Object.values(books), params=new URLSearchParams(location.search)
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const url=b=>root+'libros/'+b.id+'/'
const link=(href,text)=>`<a class="more" href="${href}">${esc(text)}</a>`
const collect=k=>library.flatMap(b=>b[k].map((item,n)=>({b,item,n,k})))
const ideas=collect('ideas'), quotes=collect('frases'), actions=collect('acciones')
const random=(arr,last)=>{const a=arr.length>1?arr.filter(x=>x!==last):arr;return a[Math.floor(Math.random()*a.length)]}
const read=k=>{try{return localStorage.getItem('btp.'+k)}catch{return null}}
function save(k,v){
  try{localStorage.setItem('btp.'+k,v)}
  catch{alert('No se pudo guardar en este navegador. Comprueba el espacio y los permisos.');return false}
  return true
}
$('theme').onclick=()=>{
  const d=document.documentElement.dataset
  d.theme=d.theme==='dark'?'light':'dark'
  save('theme',d.theme)
}
function menu(open){
  $('nav').classList.toggle('open',open)
  $('menu').setAttribute('aria-expanded',open)
  document.querySelector('nav details').open=open
}
$('menu').onclick=()=>menu(!$('nav').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('nav,#menu'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
const results=library.map(b=>[b.titulo,b.autor+' · '+b.categorias.join(', '),url(b)])
for(const {b,item,n,k} of [...ideas,...quotes]){
  results.push([item.titulo||item.texto,b.autor+' · '+(item.tema||item.etiquetas.join(', ')),url(b)+(k==='ideas'?'#idea-'+(n+1):'#frases'),JSON.stringify(item)])
}
for(const c of new Set(library.flatMap(b=>b.categorias)))results.push([c,'Categoría',root+'biblioteca/?categoria='+encodeURIComponent(c)])
function search(){
  const q=norm($('query').value.trim())
  $('results').innerHTML=results.filter(a=>norm([a[0],a[1],a[3]].join(' ')).includes(q)).map(([t,d,u])=>`<a href="${u}">${esc(t)}<small>${esc(d)}</small></a>`).join('')||'Sin resultados.'
}
$('search').onclick=()=>{$('finder').showModal();search();$('query').select()}
$('query').oninput=search
$('results').onclick=()=>$('finder').close()
function anchor(){
  const node=$(location.hash.slice(1))
  if(node?.tagName==='DETAILS'){node.open=true;node.scrollIntoView()}
}
anchor()
window.addEventListener('hashchange',anchor)

if($('featured')){
  let current=ideas.find(x=>x.b.id==='carnegie'&&x.n===6)||ideas[0]
  function feature(){
    if(!current){$('featured').textContent='Aún no hay enseñanzas.';return}
    const {b,item:i,n}=current
    $('featured').innerHTML=`<h3>${esc(i.titulo)}</h3><p>${esc(i.explicacion)}</p><small>${esc(b.titulo)} · ${esc(b.autor)}</small>`+link(url(b)+'#idea-'+(n+1),'Ver enseñanza  →')
  }
  feature()
  $('shuffle').hidden=ideas.length<2
  $('shuffle').onclick=()=>{current=random(ideas,current);feature()}
  const f=quotes[0]
  $('phrase').innerHTML=f?`<small>${esc(f.item.tipo)}</small><blockquote>${esc(f.item.texto)}</blockquote>`+link(url(f.b)+'#frases',f.b.autor):'Sin frases registradas.'
}
const addOptions=(name,values)=>[...new Set(values.filter(Boolean))].sort().forEach(x=>$(name).add(new Option(x,x)))
const matches=(name,value)=>!$(name).value||[value].flat().map(String).includes($(name).value)
function count(n){$('count').textContent=n?(n===1?'1 resultado':n+' resultados'):'Sin resultados'}
function bind(form,fn){
  $(form).onsubmit=e=>e.preventDefault()
  $(form).oninput=fn
  $(form).onreset=()=>setTimeout(fn)
  fn()
}
const years=b=>[b.fin,b.inicio].filter(Boolean).map(d=>d.slice(0,4))
if($('shelf')){
  addOptions('year',library.flatMap(years))
  addOptions('lang',library.map(b=>b.idioma))
  $('category').value=params.get('categoria')||''
  const sorters=[(a,b)=>(b.fin||b.inicio||'').localeCompare(a.fin||a.inicio||''),(a,b)=>a.titulo.localeCompare(b.titulo,'es'),(a,b)=>(b.valoracion||0)-(a.valoracion||0),(a,b)=>(b.progreso??-1)-(a.progreso??-1)]
  function display(){
    let n=0
    for(const b of [...library].sort(sorters[$('sort').selectedIndex])){
      const el=document.querySelector('[data-book="'+b.id+'"]')
      el.hidden=!(matches('category',b.categorias)&&matches('author',b.autor)&&matches('state',b.estado)&&matches('rating',b.valoracion)&&matches('year',years(b))&&matches('lang',b.idioma)&&(!$('fav').checked||b.favorito))
      if(!el.hidden)n++
      $('shelf').append(el)
    }
    count(n)
  }
  bind('library',display)
  $('sort').onchange=display
  function layout(grid){
    $('shelf').classList.toggle('grid',grid)
    $('grid').setAttribute('aria-pressed',grid)
    $('list').setAttribute('aria-pressed',!grid)
  }
  layout(read('view')!=='list')
  for(const key of ['list','grid'])$(key).onclick=()=>{layout(key==='grid');save('view',key)}
}
if($('filters')){
  const entries=$('frases')?quotes:ideas
  const topics=i=>i.etiquetas||i.tema
  addOptions('tag',entries.flatMap(x=>topics(x.item)))
  $('tag').value=params.get('tema')||''
  function filter(){
    let n=0
    all('[data-from]').forEach((el,j)=>{
      const {b,item}=entries[j]
      el.hidden=!(matches('category',b.categorias)&&matches('book',b.titulo)&&matches('tag',topics(item))&&(!$('type')||matches('type',item.tipo))&&norm(el.textContent).includes(norm($('term').value.trim())))
      if(!el.hidden)n++
    })
    count(n)
  }
  bind('filters',filter)
  for(const el of all('.tag'))el.onclick=()=>{$('tag').value=el.textContent;filter();$('tag').focus();$('filters').scrollIntoView()}
  for(const el of all('.copy'))el.onclick=async()=>{
    const t=el.closest('article').querySelector('blockquote').textContent
    try{await navigator.clipboard.writeText(t);el.textContent='Copiada'}catch{prompt('Copia la frase',t)}
  }
}

const key='journal.v1'
let data=JSON.parse(read(key)||'{}')
for(const field of all('[data-save]')){
  const k=field.dataset.save
  field.value=data[k]??field.value
  field.oninput=()=>{if(field.validity.valid){data[k]=field.value;save(key,JSON.stringify(data))}}
}
if($('export')){
  $('export').onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify({version:1,data},null,2)],{type:'application/json'}))
    a.download='beyond-the-pages.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  $('import').onclick=()=>$('file').click()
  $('file').onchange=async()=>{
    try{
      const obj=JSON.parse(await $('file').files[0].text())
      if(obj.version!==1||!obj.data||Array.isArray(obj.data)||typeof obj.data!=='object'||!Object.entries(obj.data).every(([k,v])=>/^[a-z0-9-]+\.[a-z0-9]+$/i.test(k)&&typeof v==='string'&&(!k.endsWith('.estado')||['Pendiente de aplicar','Interiorizado','En práctica'].includes(v))))throw Error()
      if(confirm('¿Reemplazar los datos locales por esta copia?')&&save(key,JSON.stringify(obj.data)))location.reload()
    }catch{$('status').textContent='Archivo no válido. Se mantienen los datos anteriores.'}
    $('file').value=''
  }
}
if($('mind')){
  const tree=$('tree'),mind=$('mind')
  let scale=1
  function zoom(x){
    scale=Math.max(.4,Math.min(2,x))
    tree.style.zoom=scale
    $('zoom').textContent=Math.round(scale*100)+' %'
  }
  $('out').onclick=()=>zoom(scale-.2)
  $('in').onclick=()=>zoom(scale+.2)
  $('zoom').onclick=()=>zoom(1)
  $('full').onclick=async()=>{
    if(document.fullscreenElement)return document.exitFullscreen()
    if(!mind.classList.contains('expanded')&&mind.requestFullscreen){
      try{await mind.requestFullscreen();return}catch{}
    }
    mind.classList.toggle('expanded')
  }
  window.addEventListener('keydown',e=>{if(e.key==='Escape')mind.classList.remove('expanded')})
  for(const node of all('#tree button'))node.onclick=()=>{
    const children=node.nextElementSibling
    if(children){
      children.hidden=!children.hidden
      node.setAttribute('aria-expanded',!children.hidden)
    }
    all('#tree button').forEach(x=>x.classList.toggle('selected',x===node))
    $('info').textContent=node.dataset.info||books[id].repaso||node.textContent
    node.scrollIntoView({block:'nearest',inline:'nearest'})
  }
}
if($('study')){
  let current
  if(books[params.get('id')])$('book').value=books[params.get('id')].titulo
  function draw(){
    const a=[$('kind').value==='Frases'?[]:ideas,$('kind').value==='Enseñanzas'?[]:quotes].flat().filter(({b})=>matches('book',b.titulo)&&matches('category',b.categorias))
    current=random(a,current)
    $('reveal').hidden=!current
    $('next').hidden=a.length<2
    if(!current){$('flash').textContent='Sin tarjetas para esta selección.';return}
    const {b,item:i}=current
    $('flash').innerHTML=`<small>${esc(i.tipo||'Enseñanza')} · ${esc(b.autor)}</small><h3>${esc(i.titulo||i.texto)}</h3><p>${random(['¿En qué situación de hoy podrías aplicar esta idea?','¿Cómo se lo explicarías a un amigo?','¿Qué harías de otra manera la próxima vez?'])}</p><div hidden id="answer">${esc(i.explicacion||i.interpretacion||b.repaso||'')}<p>${esc(i.ejemplo||'')}</p></div>`+link(url(b)+'#repaso','Resumen · '+b.titulo)
    $('reveal').textContent=i.texto?'Ver contexto':'Mostrar respuesta'
  }
  draw()
  $('next').onclick=draw
  all('#study select').forEach(el=>el.onchange=draw)
  $('reveal').onclick=()=>{$('answer').hidden=false;$('reveal').hidden=true}
  let interval
  $('timer').onclick=()=>{
    clearInterval(interval)
    const end=Date.now()+300000
    $('timer').textContent='Reiniciar'
    function tick(){
      const n=Math.ceil((end-Date.now())/1000)
      $('clock').textContent=n>0?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'Repaso completado'
      if(n<=0)clearInterval(interval)
    }
    tick();interval=setInterval(tick,1000)
  }
}
if($('stats')){
  const done=library.filter(b=>b.estado==='Terminado')
  const rated=library.filter(b=>b.valoracion)
  const pages=library.map(b=>b.leidas??(b.estado==='Terminado'?b.paginas:null)).filter(x=>x!=null)
  const metrics={'Libros':library.length,'Terminados':done.length,'En lectura':library.filter(b=>['Leyendo','Releyendo'].includes(b.estado)).length,'Pendientes':library.filter(b=>b.estado==='Pendiente').length,'Páginas leídas registradas':pages.length?pages.reduce((a,b)=>a+b,0):'—','Valoración media':rated.length?(rated.reduce((a,b)=>a+b.valoracion,0)/rated.length).toLocaleString('es',{maximumFractionDigits:2})+' / 10':'—','Enseñanzas':ideas.length,'Frases':quotes.length,'Hábitos en práctica':actions.filter(({b,item:a})=>(data[b.id+'-'+a.id+'.estado']??a.estado)==='En práctica').length}
  $('stats').innerHTML=Object.entries(metrics).map(([k,n])=>`<div class="panel">${k}<h3>${n}</h3></div>`).join('')
  function chart(title,values){
    const map=new Map()
    for(const v of values.filter(Boolean))map.set(v,(map.get(v)||0)+1)
    const rows=[...map].sort((a,b)=>b[1]-a[1]).map(([v,n])=>`<div class="row">${esc(v)}<b>${n}</b></div><progress aria-label="${esc(v)}" max="${Math.max(...map.values())}" value="${n}"></progress>`)
    $('stats').insertAdjacentHTML('beforeend',`<section class="panel"><h3>${title}</h3>${rows.join('')||'Sin datos'}</section>`)
  }
  chart('Lecturas por año',done.map(b=>b.fin?.slice(0,4)))
  chart('Categorías',library.flatMap(b=>b.categorias))
  chart('Idiomas',library.map(b=>b.idioma))
  chart('Autores más leídos',done.map(b=>b.autor))
}
