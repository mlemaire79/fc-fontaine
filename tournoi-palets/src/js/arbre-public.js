// Les rencontres sont réordonnées à chaque tirage pour relier les bons adversaires.
function drawBracket(tree){
  const f=data.finals
  const fields=terrainsFinales(f)
  const zone=tree.title==='Principal'?'principal':tree.title==='Consolante'?'consolante':'challenge'
  display.className='knockout '+zone
  display.removeAttribute('style')
  heading.textContent=tree.title
  paging.textContent=''
  if(tree.attente){
    summary.textContent='En attente du repêchage'
    note.textContent=explication(f.plan)
    display.innerHTML=`<div class="waiting"><h2>Équipes qualifiées</h2>${tree.attente.map(id=>`<b>${escapeName(id)}</b>`).join('')}</div>`
    return
  }
  const drawn=branches(tree)
  const last=drawn.at(-1)
  const champion=last.length===1&&termine(last[0],15)?vainqueur(last[0]):null
  const rounds=drawn.slice()
  let count=tree.special&&drawn.length===1?(last.length+f.plan[3])/2:last.length/2
  for(;count>=1;count/=2)rounds.push(Array(count).fill(null))
  const saved=repeches(f)
  const progress=last.filter(m=>m.b!=null&&termine(m,but(last))).length
  const total=last.filter(m=>m.b!=null).length
  summary.textContent=champion!=null?'Vainqueurs · '+data.names[champion]:
    progress===total?'Tour terminé':progress+' / '+total+' matchs terminés'
  note.textContent=champion!=null?'Finale en 15 points · Tournoi terminé':
    'Nouveau tirage à chaque tour · Les pointillés indiquent les tours à venir.'
  if(saved.length&&(tree===f.trees[0]||tree===f.trees.at(-1)&&f.plan[4])){
    note.textContent='Repêchage en '+(f.plan[3]?'Principal':'Consolante')+' · '+saved.map(id=>data.names[id]).join(' / ')
  }else if(tree.special&&!saved.length)note.textContent=explication(f.plan)

  // Sur les grands tableaux, deux moitiés convergent vers la finale centrale.
  const mirrored=rounds[0].length>=8
  const columns=mirrored?rounds.length*2-1:rounds.length
  const lines=rounds[0].length/(mirrored?2:1)
  const font=Math.min(36,display.clientWidth/columns/12,display.clientHeight/(lines*4.45+2.5))
  display.style.fontSize=Math.max(11,Math.floor(font))+'px'
  display.style.setProperty('--columns',columns)
  function card(m,i,j){
    const future=!m
    const bye=m&&m.b==null
    const winner=bye?m.a:m&&termine(m,but(rounds[i]))?vainqueur(m):null
    const label=future?'À tirer':bye?'Exemption':'Terrain '+fields.get(m)
    const line=(id,score)=>`<div class="pair ${id!=null&&winner===id?'victor':''}"><b>${id==null?'—':escapeName(id)}</b><strong>${score??''}</strong></div>`
    return `<div class="bout ${future?'pending':''}" data-node="${i}-${j}">
      <div class="bout-title">${label}</div>${line(m?.a,m?.x)}${line(m?.b,m?.y)}</div>`
  }
  function column(i,right=false){
    const games=rounds[i]
    const length=mirrored&&games.length>1?games.length/2:games.length
    const start=right?length:0
    const title=tree.special&&i===0?'Premier tour':matchStage(games.length)
    return `<section class="tree-col ${i===drawn.length-1?'current':''}">
      <div class="tree-title">${title}</div>
      <div class="tree-slots">${games.slice(start,start+length).map((m,j)=>card(m,i,start+j)).join('')}</div></section>`
  }
  display.innerHTML=rounds.map((_,i)=>column(i)).join('')+
    (mirrored?rounds.slice(0,-1).map((_,i)=>column(i,true)).reverse().join(''):'')
  // Réduire uniquement les noms qui débordent, en gardant la hauteur des lignes.
  const widths=Array.from(display.querySelectorAll('.pair b'),el=>[el,el.clientWidth,el.scrollWidth])
  for(const [el,width,needed] of widths){
    if(needed>width)el.style.fontSize=Math.max(.68,(width-1)/needed)+'em'
  }
  const bounds=display.getBoundingClientRect()
  const box=(i,j)=>display.querySelector(`[data-node="${i}-${j}"]`).getBoundingClientRect()
  let paths=''
  for(let i=1;i<rounds.length;i++){
    // Les cinq matchs du premier tour spécial donnent huit qualifiés après repêchage.
    if(tree.special&&i===1)continue
    rounds[i].forEach((m,j)=>{
      const dest=box(i,j)
      for(const source of [box(i-1,2*j),box(i-1,2*j+1)]){
        const left=source.left<dest.left
        const x1=(left?source.right:source.left)-bounds.left
        const x2=(left?dest.left:dest.right)-bounds.left
        const y1=source.top+source.height/2-bounds.top
        const y2=dest.top+dest.height/2-bounds.top
        paths+=`<path d="M${x1} ${y1} H${(x1+x2)/2} V${y2} H${x2}" ${m?'':'stroke-dasharray="4 5" opacity=".45"'}/>`
      }
    })
  }
  display.insertAdjacentHTML('beforeend',`<svg class="tree-lines" aria-hidden="true">${paths}</svg>`)
}
