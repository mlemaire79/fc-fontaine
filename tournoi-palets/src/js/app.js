const key='fcfc-palet-1', view=document.querySelector('#view'), tabs=[...document.querySelectorAll('nav [data-page]')]
const blank=()=>['','','']
let state={teams:Array.from({length:8},blank),tours:[]}
function warning(){document.querySelector('#save').textContent='Sauvegarde indisponible'}
try{state=JSON.parse(localStorage.getItem(key))||state}catch{warning()}
let {teams,tours}=state, page=5, round=0
state.hours??=[]
function persist(broadcast=true){
  try{localStorage.setItem(key,JSON.stringify(state))}catch{warning()}
  if(broadcast)window.dispatchEvent(new Event("tournament-update"))
}
function preRemplir(){
  const prenoms=['Jojo','Lulu','Momo','Gigi','Toto','Nono','Kiki','Fifi','Bibi','Dédé','Lolo','Coco','Zaza','Mimi','Riton','Pépito','Polo','Gus','Doudou','Chouchou']
  const surnoms=['la Gâchette','le Palet','la Planche','les Bons Tuyaux','le Rigolo','la Bidouille','la Malice','le Rebond','la Boulange','la Frite','le Turbo','la Biscotte','la Moustache','la Tornade','le Frisé','la Patate','le Chat','la Galette','les Bretelles','le Filou']
  const pool=melange(prenoms.flatMap(p=>surnoms.map(s=>p+' '+s)))
  const used=new Set(teams.flat().map(s=>s.trim().toLowerCase()))
  let extra=1
  for(const [i,team] of teams.entries()){
    if(!team[0].trim()){
      let n=i+1
      while(used.has('équipe '+n))n++
      team[0]='Équipe '+n
      used.add(team[0].toLowerCase())
    }
    for(const j of [1,2]){
      if(team[j].trim())continue
      let pseudo
      do{
        pseudo=pool.pop()||'Capitaine Palet '+extra++
      }while(used.has(pseudo.toLowerCase()))
      team[j]=pseudo
      used.add(pseudo.toLowerCase())
    }
  }
  state.prefilled=true
}
if(!state.prefilled&&!tours.length){
  preRemplir()
  persist()
}
const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const name=id=>escapeText(teams[id][0].trim()||'Équipe '+(id+1))
const labels=['Nom de l’équipe','Joueur 1','Joueur 2']
tabs.forEach(b=>b.onclick=()=>render(Number(b.dataset.page)))
document.querySelector('#rules').onclick=()=>location.href='reglement.html'
function render(i=page){
  page=i
  document.body.classList.toggle("qualifications",page===1&&tours.length>0&&!state.listMode)
  document.body.classList.remove("projection")
  document.body.classList.toggle('home',page===5)
  tabs.forEach(b=>b.classList.toggle('active',Number(b.dataset.page)===page))
  document.querySelector('#count').textContent=teams.length
  if(page===5)return accueil()
  if(!page) return inscriptions()
  if(page===4) return organisation()
  if(!tours.length){
    view.innerHTML='<h2>Tirage en attente</h2><p>Complétez les doublettes et générez les matchs pour commencer.</p><button>Voir les équipes</button>'
    view.querySelector('button').onclick=()=>render(0)
  }else if(page===1) matchs()
  else if(page===2) ranking()
  else finales()
  if(page===1||page===2){
    if(state.finals&&page===1){
      view.querySelectorAll('.match input').forEach(f=>f.disabled=true)
      view.querySelector('.hint').textContent='Résultats verrouillés · Annulez les phases finales pour les corriger.'
    }
    if(tours.flat().every(complete)){
      const target=page===1?view.querySelector('.links'):view
      target.insertAdjacentHTML('beforeend',' <button id="goFinal">Phases finales →</button>')
      document.querySelector('#goFinal').onclick=()=>render(3)
    }
  }
  if(page===1&&tours.length)layoutMatches()
}
function inscriptions(){
  state.registrations??=[]
  const registrations=state.registrations
  while(registrations.length<teams.length)registrations.push({})
  const locked=tours.length>0
  view.innerHTML=`<div class="line"><div><h2>Inscription des équipes</h2><p>Les noms sont préremplis. Cliquez sur un nom pour le remplacer.</p></div>
  <button class="primary" id="start">${locked?'Annuler le tirage':'Générer les matchs →'}</button></div>
  ${locked?'<p>Vous pouvez corriger les noms sans modifier les rencontres.</p>':`<form class="card setup"><label for="size">Nombre d’équipes</label><input id="size" type="number" min="5" required value="${teams.length}"><button>Appliquer</button><p>5 équipes minimum · 4 adversaires différents</p></form>`}
  <section class="card schedule">
    <h3>Horaires des qualifications</h3>
    <div class="times">${Array.from({length:4+teams.length%2},(_,i)=>
      `<label>Tour ${i+1}<input type="time" value="${escapeText(state.hours[i]||'')}"></label>`).join('')}</div>
    ${teams.length%2?'<p>La 5ᵉ rotation permet à chaque équipe de jouer quatre parties.</p>':''}
  </section>
  ${registrationPanel(state.feeCents)}
  <div class="teams">
  ${teams.map((team,i)=>`<div class="team">
    <div class="teamTitle">Équipe ${i+1}${locked?'':`<button class="remove" aria-label="Retirer l’équipe ${i+1}" ${teams.length<=5?'disabled':''}>×</button>`}</div>
    ${team.map((s,j)=>`<input data-i="${i}" data-j="${j}" aria-label="${labels[j]} · équipe ${i+1}" placeholder="${labels[j]}" value="${escapeText(s)}">`).join('')}
    ${registrationFields(registrations[i],i)}
  </div>`).join('')}
  </div>
  ${locked?'':'<button class="add">＋ Ajouter une équipe</button>'}
  <div class="line"><button id="reset">Nouveau tournoi</button><button class="primary" id="next">${locked?'Voir les matchs':'Générer les matchs →'}</button></div>`
  bindRegistrations(view,state,()=>persist(false))
  view.querySelectorAll('.times input').forEach((input,i)=>{
    input.oninput=()=>{state.hours[i]=input.value;persist()}
  })
  const fields=[...view.querySelectorAll('[data-i]')]
  fields.forEach(f=>f.onfocus=()=>f.select())
  fields.forEach(f=>f.oninput=()=>{
    teams[f.dataset.i][f.dataset.j]=f.value
    f.setCustomValidity('')
    persist()
  })
  function refresh(){persist();render()}
  document.querySelector('#reset').onclick=()=>{
    if(confirm('Effacer les équipes, les paiements, les commentaires, le tarif, les horaires et les résultats pour un nouveau tournoi ? Les listes de bénévoles, de plaques et de lots seront conservées.')){
      if(!beforePhase('Avant nouveau tournoi'))return
      teams.splice(0,teams.length,...Array.from({length:8},blank))
      preRemplir()
      state.hours=[]
      state.registrations=[]
      delete state.feeCents
      delete state.eventDate
      delete state.finals; tours.length=round=0
      refresh()
    }
  }
  function start(){
    if(locked){
      if(confirm('Supprimer le tirage et tous les scores ? Les équipes seront conservées.')){
        if(!beforePhase('Avant annulation des qualifications'))return
        delete state.finals; tours.length=round=0
        refresh()
      }
      return
    }
    const names=new Set()
    for(const f of fields){
      const s=f.value.trim().toLowerCase()
      const duplicate=f.dataset.j==='0'&&names.has(s)
      if(!s||duplicate){
        f.setCustomValidity(duplicate?'Ce nom d’équipe existe déjà.':'Complétez ce champ.')
        f.reportValidity()
        return
      }
      if(f.dataset.j==='0') names.add(s)
    }
    if(!beforePhase('Avant tirage des qualifications'))return
    tours.push(...tirage(teams.length))
    persist()
    render(1)
    window.scrollTo(0,0)
  }
  document.querySelector('#start').onclick=start
  document.querySelector('#next').onclick=()=>locked?render(1):start()
  if(locked)return
  view.querySelector('form').onsubmit=e=>{
    e.preventDefault()
    const n=Number(document.querySelector('#size').value)
    if(n<teams.length&&!confirm('Retirer les dernières équipes, leurs joueurs et leurs informations de paiement ?'))return
    registrations.splice(n)
    teams.splice(n)
    while(teams.length<n)teams.push(blank())
    preRemplir()
    refresh()
  }
  view.querySelector('.add').onclick=()=>{
    teams.push(blank());preRemplir();refresh()
    view.querySelector('[data-i="'+(teams.length-1)+'"]').focus()
  }
  view.querySelectorAll('.remove').forEach((b,i)=>b.onclick=()=>{
    if(!confirm('Retirer cette équipe et ses informations de paiement ?'))return
    registrations.splice(i,1)
    teams.splice(i,1);refresh()
  })
}
const complete=m=>termine(m)
function progress(){return tours.flat().filter(complete).length+' / '+teams.length*2+' matchs terminés'}
function matchs(){
  const games=tours[round]
  const terrains=terrainsQualification(teams.length,games.length)
  const playing=new Set(games.flatMap(m=>[m.a,m.b]))
  const rest=teams.map((_,i)=>i).filter(i=>!playing.has(i))
  const score=(m,k,id)=>`<input type="text" inputmode="numeric" maxlength="2" aria-label="Score de ${name(id)}" placeholder="–" value="${m[k]??''}">`
  view.innerHTML=`${state.listMode?'<h2>Feuilles de match</h2>':''}<div class="matchbar">
  <div class="actions">${tours.map((_,i)=>`<button class="${round===i?'selected':''}">Tour ${i+1}${state.hours[i]?`<time>${escapeText(state.hours[i])}</time>`:''}</button>`).join('')}</div>
  <span id="progress">${progress()}</span>
  <button id="switchMode">${state.listMode?'▦ Vue grille':'✎ Saisie des scores'}</button>
  <button id="expand" aria-pressed="false">⛶ Agrandir</button></div>
  <div class="matchinfo"><p class="hint">Victoire à 13 points · Effacez un score pour retirer le résultat.</p>
  ${rest.length?`<button popovertarget="rest">Au repos · ${rest.length===1?name(rest[0]):rest.length+' équipes'}</button><div id="rest" popover><h3>Au repos · Tour ${round+1}</h3>${rest.map(name).join(' · ')}</div>`:''}
  <div class="links"><button id="rank">Classement →</button></div></div>
  <div class="fixtures${state.listMode?' card':''}">${games.map((m,i)=>`<div class="fixture"><span class="terrain">Terrain <strong>${terrains[i]}</strong></span><div class="match ${complete(m)?'done':''}"><b title="${name(m.a)}">${name(m.a)}</b>${score(m,'x',m.a)} – ${score(m,'y',m.b)}<b title="${name(m.b)}">${name(m.b)}</b></div></div>`).join('')}</div>`
  view.querySelector('#switchMode').onclick=()=>{
    state.listMode=!state.listMode
    persist()
    render(1)
    window.scrollTo(0,0)
  }
  const expand=view.querySelector('#expand')
  function project(on){
    document.body.classList.toggle('projection',on)
    expand.textContent=on?'↙ Réduire':'⛶ Agrandir'
    expand.setAttribute('aria-pressed',String(on))
    layoutMatches()
  }
  expand.onclick=()=>project(!document.body.classList.contains('projection'))
  view.querySelectorAll('.actions button').forEach((b,i)=>b.onclick=()=>{
    const large=document.body.classList.contains('projection')
    round=i
    render(1)
    if(large)view.querySelector('#expand').click()
  })
  view.querySelector('#rank').onclick=()=>render(2)
  view.querySelectorAll('.match').forEach((row,i)=>{
    const m=games[i]
    row.querySelectorAll('input').forEach((f,j)=>{
      const key=j?'y':'x'
      f.onfocus=()=>f.select()
      f.oninput=()=>{
        if(!/^\d{0,2}$/.test(f.value)||+f.value>13){
          f.value=m[key]??''
          f.setCustomValidity('Score attendu entre 0 et 13.')
          f.reportValidity()
          return
        }
        f.setCustomValidity('')
        if(f.value!==''&&games.every(game=>game.x==null&&game.y==null)){
          if(!beforePhase('Avant saisie · Qualifications · Tour '+(round+1))){f.value='';return}
        }
        m[key]=f.value===''?null:+f.value
        row.classList.toggle('done',complete(m))
        document.querySelector('#progress').textContent=progress()
        persist()
      }
    })
  })
}
function awardsPanel(awards){
  if(!awards)return ''
  return `<details class="awards" open>
    <summary>🏆 Les récompenses des qualifications</summary>
    <section>${awardCards(awards,teams.length,name)}</section>
  </details>`
}

function ranking(){
  let rank=1
  const finals=state.finals
  const [p,h,c]=finals?.plan||formatTournoi(teams.length)
  const rows=classement(teams,tours)
  const awards=recompenses(rows,tours)
  // Reprendre le départage enregistré lors du lancement des phases finales.
  if(finals?.plan){
    const order=new Map(finals.ids.map((id,i)=>[id,i]))
    rows.sort((a,b)=>order.get(a.id)-order.get(b.id))
  }
  const groups=groupesClassement([p,h,c])
  const legend=`<div class="legend">${groups.filter(([, ,count])=>count).map(([zone,label,count])=>
    `<strong class="${zone}">${label} · ${count} équipes</strong>`).join('')}</div>`
  view.innerHTML=`<div class="line"><h2>Classement général</h2><span>${progress()}</span></div>
  ${awardsPanel(awards)}
  <p>${finals?.plan?'Répartition initiale des tableaux, avant repêchage.':'Répartition provisoire. Les ex æquo seront départagés au tirage des phases finales.'}</p>
  ${legend}
  <div class="card"><table class="standings"><thead><tr><th>Rang</th><th>Équipe</th><th>Joués</th><th>Victoires</th><th>Diff.</th><th>Marqués</th><th>Subis</th></tr></thead><tbody>
  ${rows.map((r,i)=>{
    if(i&&compare(r,rows[i-1]))rank=i+1
    const [zone,label]=groups[i<p?0:i<p+h?1:2]
    return `<tr class="${zone}" title="${label}"><td>${rank}</td><td><b>${name(r.id)}</b><p>${teams[r.id].slice(1).map(escapeText).join(' & ')}</p></td><td>${r.j}</td><td>${r.v}</td><td>${r.d>0?'+':''}${r.d}</td><td>${r.p}</td><td>${r.c}</td></tr>`
  }).join('')}</tbody></table></div>${legend}<p>Départage par victoires, différence de points, points marqués puis points subis (du plus faible au plus élevé). En cas d’égalité complète, les équipes partagent le même rang.</p>`
}
render()

function layoutMatches(){
  if(state.listMode)return
  const grid=view.querySelector('.fixtures')
  if(!grid)return
  const area=grid.getBoundingClientRect()
  const height=Math.max(0,window.innerHeight-area.top-window.scrollY-12)
  const count=grid.childElementCount
  let best=0,rows=count
  // Choisir la grille qui laisse le plus de place aux noms et aux scores.
  for(let cols=1;cols<=Math.min(count,Math.max(1,Math.floor(area.width/320)));cols++){
    const lines=Math.ceil(count/cols)
    const size=Math.min((area.width/cols-8)/26,(height/lines-6)/2.75)
    if(size>best){best=size;rows=lines}
  }
  grid.style.setProperty('--rows',rows)
  grid.style.setProperty('--size',Math.max(13,Math.min(36,Math.floor(best)))+'px')
  grid.style.setProperty('--available',height+'px')
}
window.addEventListener('resize',layoutMatches)
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('projection'))view.querySelector('#expand').click()
})

// Un tableau de bord ouvert dans un autre onglet suit les saisies locales.
window.addEventListener('storage',event=>{
  if(page!==5||event.key!==key||!event.newValue)return
  state=JSON.parse(event.newValue)
  teams=state.teams
  tours=state.tours
  state.hours??=[]
  if(!tours[round])round=0
  render(5)
  window.dispatchEvent(new Event('tournament-update'))
})
