'use strict'
{
  const b=books[id], mind=$('mind'), tree=$('tree'), view=$('viewport'), canvas=$('canvas')
  const opened=new Set()
  let expanding=-1
  let scale=1,width,height,compact=false,mode="auto"
  const lines=document.createElementNS('http://www.w3.org/2000/svg','svg')
  lines.setAttribute('aria-hidden','true')
  tree.append(lines)
  function node(label,cls,action){
    const btn=document.createElement('button')
    btn.className=cls
    btn.textContent=label
    btn.onclick=action
    tree.append(btn)
    return btn
  }
  const main=node(b.titulo,'central',()=>{
    $('info').textContent=b.repaso||b.titulo
    opened.clear()
    mode='auto'
    layout(main)
  })
  main.title='Contraer todas las ramas'
  const info=$('info')
  function preview(n){
    const idea=b.ideas[n-1]
    info.innerHTML=link('#idea-'+n,idea.titulo+' →')+'<div>'+esc(idea.explicacion)+'</div>'+
      (idea.ejemplo?'<p class="example"><b>Ejemplo</b> '+esc(idea.ejemplo)+'</p>':'')+reference(idea)
    info.scrollTop=0
  }
  // Reuse the outline's real fragment links, including its quote associations.
  function ideaNode(n,tone){
    const leaf=document.querySelector('#hierarchy [data-idea="'+n+'"]').cloneNode(true)
    leaf.className='twig'+tone
    leaf.querySelector('.read-idea').textContent=b.ideas[n-1].titulo+' →'
    const quotes=leaf.querySelectorAll('.read-quote')
    quotes.forEach((a,i)=>a.textContent=(quotes.length>1?'Frase '+(i+1):'Ver frase')+' →')
    function show(a){
      if(a?.classList.contains('read-quote')){
        const quote=b.frases[Number(a.hash.slice(7))-1]
        info.innerHTML=link(a.hash,quote.tipo+' →')+'<div>'+esc(quote.texto)+'</div>'+reference(quote)
        info.scrollTop=0
      }else preview(n)
    }
    leaf.addEventListener('focusin',e=>show(e.target))
    leaf.onpointerover=e=>{if(e.pointerType==='mouse')show(e.target)}
    tree.append(leaf)
    return leaf
  }
  const branches=b.ramas.map((g,i)=>{
    const tone=' tone'+(i%4)
    const head=node(g.titulo,'branch'+tone,()=>{
      if(opened.has(i))opened.delete(i)
      else opened.add(i)
      $('info').textContent=g.detalle||g.titulo
      mode='auto'
      expanding=opened.has(i)?i:-1
      layout(head)
      if(expanding===i){
        if(g.ideas.length)preview(g.ideas[0])
        leaves.forEach((leaf,j)=>appear(leaf,Math.min(j,5)*24,compact?'0 5px':(i%2?-6:6)+'px 0'))
        expanding=-1
      }
      appear(info)
    })
    const leaves=g.ideas.map(n=>ideaNode(n,tone))
    return {head,leaves,side:i%2?1:-1}
  })
  function place(el,x,y){
    el.cx=x;el.cy=y
    el.style.left=x-el.offsetWidth/2+'px'
    el.style.top=y-el.offsetHeight/2+'px'
  }
  function connect(a,z,sign,i){
    const x=a.cx+sign*a.offsetWidth/2,x2=z.cx-sign*z.offsetWidth/2,mid=(x+x2)/2
    line(`M${x} ${a.cy} C${mid} ${a.cy},${mid} ${z.cy},${x2} ${z.cy}`,i)
  }
  function line(d,i){
    const path=document.createElementNS(lines.namespaceURI,'path')
    path.setAttribute('d',d)
    path.setAttribute('class','tone'+(i%4))
    lines.append(path)
    if(i===expanding&&!reduced.matches){
      path.setAttribute('pathLength','1')
      motion(path,[{strokeDasharray:'1',strokeDashoffset:1},{strokeDasharray:'1',strokeDashoffset:0}],revealTime)
    }
  }
  // A vertical spine keeps labels at reading size on narrow screens.
  function vertical(){
    width=view.clientWidth
    let y=14
    function row(el,left){
      place(el,left+el.offsetWidth/2,y+el.offsetHeight/2)
      y+=el.offsetHeight+14
    }
    function join(parent,child,rail,i){
      const x=child.cx-child.offsetWidth/2
      line(`M${rail} ${parent.cy+parent.offsetHeight/2} V${child.cy-10} Q${rail} ${child.cy} ${rail+10} ${child.cy} H${x}`,i)
    }
    row(main,10)
    branches.forEach(({head,leaves},i)=>{
      row(head,34)
      join(main,head,19,i)
      for(const leaf of leaves.filter(el=>!el.hidden)){
        row(leaf,58)
        join(head,leaf,43,i)
      }
    })
    height=y
  }
  function radial(){
    const sides=[-1,1].map(side=>branches.filter(g=>g.side===side))
    for(const g of branches){
      g.span=Math.max(138,g.head.offsetHeight+32,g.leaves.reduce((s,el)=>s+(el.hidden?0:el.offsetHeight+14),0)+12)
    }
    const size=side=>side.reduce((n,g)=>n+g.span,0)
    const extent=side=>side.some(g=>!g.leaves[0]?.hidden&&g.leaves.length)?550:316
    const centerX=extent(sides[0])
    width=centerX+extent(sides[1])
    height=Math.max(320,main.offsetHeight+26,...sides.map(size))+20
    const centerY=height/2
    place(main,centerX,centerY)
    for(const side of sides){
      let top=centerY-size(side)/2
      for(const g of side){
        const i=branches.indexOf(g), y=top+g.span/2,sign=g.side
        place(g.head,centerX+sign*210,y)
        connect(main,g.head,sign,i)
        const visible=g.leaves.filter(el=>!el.hidden)
        let at=y-visible.reduce((s,el)=>s+el.offsetHeight+14,0)/2
        for(const leaf of visible){
          place(leaf,centerX+sign*438,at+leaf.offsetHeight/2+7)
          at+=leaf.offsetHeight+14
          connect(g.head,leaf,sign,i)
        }
        top+=g.span
      }
    }
  }
  function layout(anchor){
    if(!view.clientWidth)return
    playing.get(tree)?.cancel()
    const oldY=anchor?.cy*scale-view.scrollTop,previous=focusPoint()
    lines.replaceChildren()
    const wasCompact=compact
    compact=view.clientWidth<624
    if(wasCompact!==compact)mode='auto'
    tree.classList.toggle('compact',compact)
    if(compact)tree.style.width=view.clientWidth+'px'
    branches.forEach(({head,leaves},i)=>{
      head.setAttribute('aria-expanded',opened.has(i))
      leaves.forEach(el=>el.hidden=!opened.has(i))
    })
    if(compact)vertical()
    else radial()
    tree.style.width=width+'px'
    tree.style.height=height+'px'
    if(mode==='fit')fit()
    else if(mode==='manual')resize(scale,previous)
    else if(compact){
      const top=anchor&&anchor!==main?Math.max(0,anchor.cy-Math.min(oldY||60,80)):0
      resize(1,{cx:width/2,cy:top+view.clientHeight/2})
    }else{
      const s=Math.min(1.15,view.clientWidth/width,view.clientHeight/height)
      const focus=anchor&&anchor!==main&&s<.94?anchor:main
      resize(Math.max(.94,s),focus)
    }
  }
  function resize(s,focus){
    scale=s
    const w=view.clientWidth,h=view.clientHeight
    const x=compact?Math.max(0,w-width*s)/2:w/2
    const y=compact?Math.max(0,h-height*s)/2:h/2
    canvas.style.width=width*s+2*x+'px'
    canvas.style.height=height*s+2*y+'px'
    tree.style.transform='scale('+s+')'
    tree.style.left=x+'px';tree.style.top=y+'px'
    view.scrollTo((focus?.cx??width/2)*s+x-w/2,(focus?.cy??height/2)*s+y-h/2)
    $('in').disabled=s>=2
    $('out').disabled=s<=.35
    $('fit').title='Ajustar al espacio · '+Math.round(s*100)+' %'
  }
  function fit(){
    mode='fit'
    resize(Math.min(1.15,view.clientWidth/width,view.clientHeight/height))
  }
  function focusPoint(){
    return {cx:(view.scrollLeft+view.clientWidth/2-tree.offsetLeft)/scale,
            cy:(view.scrollTop+view.clientHeight/2-tree.offsetTop)/scale}
  }
  // Interpolate the visible map as a whole so paths never lag behind the nodes.
  function moveMap(update){
    if(reduced.matches)return update()
    const before=tree.getBoundingClientRect()
    playing.get(tree)?.cancel()
    update()
    const after=tree.getBoundingClientRect()
    if(!after.width)return
    const dx=before.left-after.left,dy=before.top-after.top
    const start=before.width/after.width*scale
    motion(tree,[{transform:'translate('+dx+'px,'+dy+'px) scale('+start+')'},{transform:tree.style.transform}])
  }
  for(const event of ['pointerdown','wheel'])view.addEventListener(event,()=>playing.get(tree)?.cancel(),{passive:true})
  $('fit').onclick=()=>moveMap(fit)
  $('center').onclick=()=>moveMap(()=>{mode='auto';layout(main)})
  for(const [key,step] of [['in',.2],['out',-.2]])$(key).onclick=()=>moveMap(()=>{
    mode='manual'
    resize(Math.max(.35,Math.min(2,scale+step)),focusPoint())
  })
  function graph(on){
    pressed($('graph'),on);pressed($('outline'),!on)
    $('hierarchy').hidden=on
    for(const el of [view,$('info'),$('controls')])el.hidden=!on
    if(on)layout()
    else exit()
  }
  $('graph').onclick=()=>{if(view.hidden){graph(true);appear(view)}}
  $('outline').onclick=()=>{if(!view.hidden){graph(false);appear($('hierarchy'))}}
  $('full').onclick=async()=>{
    if(document.fullscreenElement)return document.exitFullscreen()
    if(!mind.classList.contains('expanded')&&mind.requestFullscreen){
      try{await mind.requestFullscreen();return}catch{}
    }
    mind.classList.toggle('expanded')
    syncFull()
  }
  function syncFull(){
    const full=Boolean(document.fullscreenElement)||mind.classList.contains('expanded')
    $('full').setAttribute('aria-label',full?'Salir de pantalla completa':'Pantalla completa')
    pressed($('full'),full)
    for(const sibling of all('header,footer,aside,.lead,.content>.more,.prose>section:not(#mapa)'))sibling.inert=full
  }
  document.addEventListener('fullscreenchange',syncFull)
  async function exit(){
    if(document.fullscreenElement)await document.exitFullscreen()
    mind.classList.remove('expanded')
    syncFull()
  }
  mind.addEventListener('click',async e=>{
    const a=e.target.closest('a[href^="#"]')
    if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
    if(!document.fullscreenElement&&!mind.classList.contains('expanded'))return
    e.preventDefault()
    const hash=a.hash
    await exit()
    requestAnimationFrame(()=>{
      if(location.hash!==hash)location.hash=hash
      const target=$(hash.slice(1))
      target.focus({preventScroll:true})
      target.scrollIntoView({behavior:behavior()})
    })
  })
  addEventListener('keydown',e=>{if(e.key==='Escape')exit()})
  let drag
  view.onpointerdown=e=>{
    if(e.pointerType==='mouse'&&!e.target.closest('button,a')){
      view.setPointerCapture(e.pointerId)
      drag=[view.scrollLeft+e.clientX,view.scrollTop+e.clientY]
    }
  }
  view.onpointermove=e=>{if(drag)view.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY)}
  view.onlostpointercapture=()=>drag=null
  graph(innerWidth>=640)
  let previousWidth=0,previousHeight=0
  new ResizeObserver(()=>{
    if(!view.clientWidth||previousWidth===view.clientWidth&&previousHeight===view.clientHeight)return
    previousWidth=view.clientWidth
    previousHeight=view.clientHeight
    layout()
  }).observe(view)
  document.fonts.ready.then(()=>layout())
}
