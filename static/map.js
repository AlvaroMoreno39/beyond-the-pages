'use strict'
{
  const b=books[id], mind=$('mind'), tree=$('tree'), view=$('viewport'), canvas=$('canvas')
  const opened=new Set()
  let scale=1,fitMode=true,centerX,centerY,width,height,selection=null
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
    fitMode=true
    layout()
  })
  main.title='Contraer todas las ramas'
  const branches=b.ramas.map((g,i)=>{
    const tone=' tone'+(i%4)
    const head=node(g.titulo,'branch'+tone,()=>{
      if(opened.has(i))opened.delete(i)
      else opened.add(i)
      $('info').textContent=g.detalle||g.titulo
      fitMode=true
      layout()
      if(opened.has(i)){
        if(scale<.76){resize(.85,head)}
        leaves.forEach(appear)
      }
    })
    const leaves=g.ideas.map(n=>{
      const idea=b.ideas[n-1]
      const leaf=node(idea.titulo,'twig'+tone,()=>{
        selection?.classList.remove('selected')
        selection=leaf
        leaf.classList.add('selected')
        $('info').innerHTML='<b>'+esc(idea.titulo)+'</b> · '+esc(idea.explicacion)+(idea.ejemplo?' '+esc(idea.ejemplo):'')
      })
      return leaf
    })
    return {head,leaves,side:i%2?1:-1}
  })
  function place(el,x,y){
    el.cx=x;el.cy=y
    el.style.left=x-el.offsetWidth/2+'px'
    el.style.top=y-el.offsetHeight/2+'px'
  }
  function connect(a,z,sign,i){
    const x=a.cx+sign*a.offsetWidth/2,x2=z.cx-sign*z.offsetWidth/2,mid=(x+x2)/2
    const path=document.createElementNS(lines.namespaceURI,'path')
    path.setAttribute('d',`M${x} ${a.cy} C${mid} ${a.cy},${mid} ${z.cy},${x2} ${z.cy}`)
    path.setAttribute('class','tone'+(i%4))
    lines.append(path)
  }
  function layout(){
    if(!view.clientWidth)return
    lines.replaceChildren()
    const sides=[-1,1].map(side=>branches.filter(g=>g.side===side))
    branches.forEach(({head,leaves},i)=>{
      head.setAttribute('aria-expanded',opened.has(i))
      leaves.forEach(el=>el.hidden=!opened.has(i))
    })
    for(const g of branches){
      g.span=Math.max(138,g.head.offsetHeight+32,g.leaves.reduce((s,el)=>s+(el.hidden?0:el.offsetHeight+14),0)+12)
    }
    const size=side=>side.reduce((n,g)=>n+g.span,0)
    const extent=side=>side.some(g=>!g.leaves[0]?.hidden&&g.leaves.length)?550:316
    centerX=extent(sides[0])
    width=centerX+extent(sides[1])
    height=Math.max(320,...sides.map(size))+20
    centerY=height/2
    tree.style.width=width+'px';tree.style.height=height+'px'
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
    if(fitMode)fit()
    else resize(scale)
  }
  function resize(s,focus){
    scale=s
    const w=view.clientWidth,h=view.clientHeight
    canvas.style.width=width*s+w+'px'
    canvas.style.height=height*s+h+'px'
    tree.style.transform='scale('+s+')'
    tree.style.left=w/2+'px';tree.style.top=h/2+'px'
    view.scrollTo((focus?.cx??width/2)*s,(focus?.cy??height/2)*s)
    $('in').disabled=s>=2
    $('out').disabled=s<=.35
    $('fit').title='Ajustar al espacio · '+Math.round(s*100)+' %'
  }
  function fit(){
    fitMode=true
    resize(Math.min(1.15,view.clientWidth/width,view.clientHeight/height))
  }
  $('fit').onclick=fit
  $('center').onclick=()=>resize(scale,main)
  for(const [key,step] of [['in',.2],['out',-.2]])$(key).onclick=()=>{
    fitMode=false
    resize(Math.max(.35,Math.min(2,scale+step)),{cx:view.scrollLeft/scale,cy:view.scrollTop/scale})
  }
  function graph(on){
    pressed($('graph'),on);pressed($('outline'),!on)
    $('hierarchy').hidden=on
    for(const el of [view,$('info'),$('controls')])el.hidden=!on
    if(on){layout();if(view.clientWidth<540)resize(.91,main)}
  }
  $('graph').onclick=()=>graph(true)
  $('outline').onclick=()=>graph(false)
  $('full').onclick=async()=>{
    if(document.fullscreenElement)return document.exitFullscreen()
    if(!mind.classList.contains('expanded')&&mind.requestFullscreen){
      try{await mind.requestFullscreen();return}catch{}
    }
    mind.classList.toggle('expanded')
  }
  function exit(){
    if(document.fullscreenElement)document.exitFullscreen()
    mind.classList.remove('expanded')
  }
  $('hierarchy').onclick=e=>{if(e.target.closest('a'))exit()}
  addEventListener('keydown',e=>{if(e.key==='Escape')exit()})
  let drag
  view.onpointerdown=e=>{
    if(e.pointerType==='mouse'&&!e.target.closest('button')){
      view.setPointerCapture(e.pointerId)
      drag=[view.scrollLeft+e.clientX,view.scrollTop+e.clientY]
    }
  }
  view.onpointermove=e=>{if(drag)view.scrollTo(drag[0]-e.clientX,drag[1]-e.clientY)}
  view.onlostpointercapture=()=>drag=null
  graph(innerWidth>=640)
  new ResizeObserver(layout).observe(view)
  document.fonts.ready.then(layout)
}
