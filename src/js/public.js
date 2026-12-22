const display=document.querySelector('#display')
const heading=document.querySelector('#title')
const summary=document.querySelector('#summary')
const note=document.querySelector('#note')
const paging=document.querySelector('#paging')
let data,slide=0,slides=1,timer,openerDoc
const escapeName=id=>data.names[id].replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')

function showPoster(){
  display.className='welcome'
  if(!display.firstElementChild?.matches('img')){
    display.replaceChildren(document.querySelector('#poster').content.cloneNode(true))
  }
}
showPoster()

window.fcfcDisplayVersion=typeof drawBracket==='function'?'palmares-5':null
function connect(){
  try{
    if(!window.opener||window.opener.closed){
      if(data)note.textContent='Poste organisateur déconnecté · Derniers résultats reçus'
      clearInterval(timer)
      return
    }
    const admin=window.opener.document
    if(admin.readyState==='loading'||!admin.querySelector('#broadcast'))return
    if(openerDoc!==admin||!data){
      openerDoc=admin
      window.opener.postMessage('fcfc-ready',location.origin==='null'?'*':location.origin)
    }
  }catch{}
}
window.addEventListener('message',e=>{
  if(e.source!==window.opener||e.origin!==location.origin||e.data?.type!=='fcfc-display')return
  const next=e.data
  const restart=!data||next.mode!==data.mode||next.selected!==data.selected||next.tours.length!==data.tours.length
  data=next
  if(restart){slide=0;clearInterval(timer);timer=null}
  draw()
})
window.addEventListener('resize',()=>{if(data)draw()})
connect()
setInterval(connect,2000)

function pageLayout(count,ranking,finals){
  const width=display.clientWidth,height=display.clientHeight
  const minWidth=ranking?395:335
  const maxCols=Math.max(1,Math.floor(width/minWidth))
  const maxRows=Math.max(1,Math.floor((height-(ranking?34:0))/(ranking?34:finals?49:42)))
  const pages=Math.ceil(count/(maxCols*maxRows))
  const perPage=Math.ceil(count/pages)
  let best=0,cols=1,rows=1
  for(let n=1;n<=Math.min(maxCols,perPage);n++){
    const lines=Math.ceil(perPage/n)
    if(lines>maxRows)continue
    const size=Math.min((width/n-12)/(ranking?26:24),(height/(lines+(ranking?1:0))-6)/(ranking?1.8:finals?3.6:3))
    if(size>best){best=size;cols=n;rows=lines}
  }
  return {pages,perPage,cols,rows,size:Math.max(12,Math.min(ranking?36:48,Math.floor(best)))}
}
function rankingView(){
  const {names,tours,finals}=data
  const [p,h,c]=finals?.plan||formatTournoi(names.length)
  const rows=classement(names,tours)
  if(finals){
    const order=new Map(finals.ids.map((id,i)=>[id,i]))
    rows.sort((a,b)=>order.get(a.id)-order.get(b.id))
  }
  let rank=1
  const items=rows.map((r,i)=>{
    if(i&&compare(r,rows[i-1]))rank=i+1
    const zone=i<p?'principal':i<p+h?'challenge':'consolante'
    return `<div class="standing ${zone}"><strong>${rank}</strong><b>${escapeName(r.id)}</b><div>${r.j}</div><strong>${r.v}</strong><div>${r.d>0?'+':''}${r.d}</div><div>${r.p}</div></div>`
  })
  const legend=groupesClassement([p,h,c]).filter(([, ,count])=>count)
  return {items,ranking:true,title:'Classement '+(tours.flat().every(m=>termine(m))?'des qualifications':'provisoire'),
    summary:names.length+' doublettes',note:legend.map(([zone,label])=>`<strong class="${zone}">${label}</strong>`).join('')+'  ·  J joués · V victoires · Diff. écart · P marqués'}
}
function matchCard(m,terrain,stage='',target=13,zone=''){
  const won=termine(m,target)?vainqueur(m):null
  return `<article class="${zone}"><div class="court"><small>Terrain</small><strong>${terrain}</strong></div>
    ${stage?`<div class="stage-label">${stage}</div>`:''}
    <div class="versus"><b class="${won===m.a?'winner':''}">${escapeName(m.a)}</b>
    <strong>${m.x??'–'} : ${m.y??'–'}</strong>
    <b class="${won===m.b?'winner':''}">${escapeName(m.b)}</b></div></article>`
}
function matchView(){
  const {names,tours,selected,hours}=data
  const round=tours[selected]
  const fields=terrainsQualification(names.length,round.length)
  const occupied=new Set(round.flatMap(m=>[m.a,m.b]))
  const rest=names.map((_,i)=>i).filter(i=>!occupied.has(i))
  return {items:round.map((m,i)=>matchCard(m,fields[i])),
    title:'Tour '+(selected+1)+(hours[selected]?' · '+hours[selected]:''),
    summary:round.filter(m=>termine(m)).length+' / '+round.length+' terminés',
    note:rest.length===1?'Au repos · '+escapeName(rest[0]):rest.length?'Seules les équipes affichées jouent cette rotation.':'Qualifications · Parties en 13 points'}
}
function matchStage(count){
  return ({1:'Finale',2:'Demi-finale',4:'Quart de finale',8:'Huitième de finale',16:'Seizième de finale'})[count]||'1/'+count+' de finale'
}
function finalsView(){
  const {finals}=data,fields=terrainsFinales(finals),items=[],notes=[]
  for(const tree of finals.trees){
    const round=tree.rounds.at(-1)
    if(!round){notes.push(tree.title+' en attente du repêchage');continue}
    const zone=tree.title==='Principal'?'principal':tree.title==='Consolante'?'consolante':'challenge'
    const stage=tree.special&&tree.rounds.length===1?'Premier tour':matchStage(round.length)
    const label=stage+' · '+tree.title
    for(const m of round){
      if(m.b==null)continue
      items.push(matchCard(m,fields.get(m),label,but(round),zone))
      if(round.length===1&&termine(m,15))notes.push(tree.title+' · '+escapeName(vainqueur(m)))
    }
  }
  return {title:'Phases finales',items,finals:true,summary:'Terrains en cours',note:notes.join('   /   ')||'Le numéro indique le terrain · Finales en 15 points'}
}
function startRotation(){
  if(!timer)timer=setInterval(()=>{slide=(slide+1)%slides;draw()},20000)
}
function draw(){
  const {mode,tours,finals}=data
  if(!tours.length||mode==='pause'||['finals','bracket','brackets'].includes(mode)&&!finals){
    heading.textContent='Bienvenue'
    summary.textContent=paging.textContent=''
    showPoster()
    note.textContent='FC Fontaine-le-Comte · Palet fonte sur plomb'
    return
  }
  if(mode==='awards'){
    drawAwards()
    return
  }
  if(mode==='brackets'){
    slides=finals.trees.length
    slide%=slides
    drawBracket(finals.trees[slide])
    paging.textContent=(slide+1)+' / '+slides+' · 20 s'
    startRotation()
    return
  }
  if(mode==='bracket'){
    drawBracket(finals.trees.find(t=>t.title===data.treeTitle)||finals.trees[0])
    return
  }
  const views=mode==='auto'?[matchView(),rankingView()]:[mode==='ranking'?rankingView():mode==='finals'?finalsView():matchView()]
  views.forEach(v=>Object.assign(v,pageLayout(v.items.length,v.ranking,v.finals)))
  slides=views.reduce((sum,v)=>sum+v.pages,0)
  slide%=slides
  let index=slide
  const v=views.find(v=>{if(index<v.pages)return true;index-=v.pages;return false})
  heading.textContent=v.title
  summary.textContent=v.summary
  paging.textContent=slides>1?(slide+1)+' / '+slides+' · 20 s':''
  note.innerHTML=v.note
  display.className=v.ranking?'rankings':'games'
  display.style.setProperty('--cols',v.cols)
  display.style.setProperty('--lines',v.rows)
  display.style.fontSize=v.size+'px'
  const items=v.items.slice(index*v.perPage,(index+1)*v.perPage)
  if(v.ranking){
    const columns=[]
    for(let i=0;i<items.length;i+=v.rows){
      columns.push(`<section><div class="standing headings"><div>N°</div><div>Équipe</div><div>J</div><div>V</div><div>Diff.</div><div>P</div></div>${items.slice(i,i+v.rows).join('')}</section>`)
    }
    display.innerHTML=columns.join('')
  }else display.innerHTML=items.join('')
  startRotation()
}
const full=document.querySelector('#fullscreen')
full.onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{
    window.alert('Plein écran refusé. Ferme cet écran public et rouvre-le depuis le poste organisateur, ou utilise le menu Affichage de ton navigateur.')
  }
}
window.addEventListener('keydown',e=>{if(!e.repeat&&e.key.toLowerCase()==='f'&&!e.metaKey&&!e.ctrlKey)full.click()})

function drawAwards(){
  const {names,tours}=data
  const awards=recompenses(classement(names,tours),tours)
  if(!awards)return showPoster()
  heading.textContent='Récompenses des qualifications'
  summary.textContent=names.length+' équipes'
  display.removeAttribute('style')
  display.className='prizes'
  display.innerHTML=awardCards(awards,names.length,escapeName)
  const lists=[...display.querySelectorAll('article div')]
  const limit=Math.max(1,Math.floor(lists[0].clientHeight/parseFloat(getComputedStyle(lists[0]).lineHeight)))
  slides=Math.max(1,...lists.map(list=>Math.ceil(list.childElementCount/limit)))
  slide%=slides
  for(const list of lists){
    if(list.childElementCount<=limit)continue
    const start=(slide*limit)%list.childElementCount
    const winners=[...list.children]
    list.replaceChildren(...Array.from({length:limit},(_,i)=>winners[(start+i)%winners.length]))
  }
  note.textContent=slides>1?'Les équipes ex æquo défilent toutes les 20 secondes.':'Bravo aux doublettes !'
  paging.textContent=slides>1?(slide+1)+' / '+slides+' · 20 s':''
  if(slides>1)startRotation()
  else{clearInterval(timer);timer=null}
}
