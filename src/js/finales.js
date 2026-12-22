let currentTree=0
function titre(n){
  return ({1:'Finale',2:'Demi-finales',4:'Quarts de finale',8:'Huitièmes de finale'})[n]||'1/'+n+' de finale'
}
function finales(){
  const f=state.finals
  view.innerHTML='<div class="line"><h2>Phases finales</h2><span>'+progress()+'</span></div>'
  if(!f&&!tours.flat().every(complete)){
    view.insertAdjacentHTML('beforeend','<p>Chaque équipe doit avoir terminé ses quatre parties. Chaque résultat doit comporter un vainqueur à 13 points.</p><button>Reprendre la saisie</button>')
    view.querySelector('button').onclick=()=>{
      round=tours.findIndex(t=>!t.every(complete))
      render(1)
    }
    return
  }
  if(!f)return configFinales()
  if(!f.plan){
    view.insertAdjacentHTML('beforeend','<p>Ancien format enregistré. Les scores restent sauvegardés tant que vous ne relancez pas les phases finales.</p><button>Passer au nouveau règlement</button>')
    view.querySelector('button').onclick=()=>{
      if(confirm('Supprimer les anciens tableaux et leurs résultats ? Les qualifications seront conservées.')){
        delete state.finals;persist();render(3)
      }
    }
    return
  }
  currentTree=Math.min(currentTree,f.trees.length-1)
  view.insertAdjacentHTML('beforeend',`<div class="actions">${f.trees.map((t,i)=>`<button class="${i===currentTree?'selected':''}">${t.title}</button>`).join('')}</div>
  <div id="archive"></div><div id="board"></div><hr><button id="cancel">Annuler les phases finales</button>`)
  view.querySelectorAll('.actions button').forEach((b,i)=>b.onclick=()=>{currentTree=i;finales()})
  view.querySelector('#cancel').onclick=()=>{
    if(!confirm('Supprimer tous les tableaux et scores des phases finales ? Les quatre parties de classement seront conservées.'))return
    if(!beforePhase('Avant annulation des phases finales'))return
    delete state.finals
    persist();finales()
  }
  updateArchive(f)
  drawTree(f,f.trees[currentTree])
}
function configFinales(){
  const rows=classement(teams,tours), n=rows.length
  const ties=rows.some((r,i)=>i&&compare(r,rows[i-1])===0)
  const plan=formatTournoi(n)
  const labels=['Principal','Challenge Principal','Consolante']
  view.insertAdjacentHTML('beforeend',`<div class="card plan">
  <b>${n} équipes · Répartition selon le classement</b>
  ${formats[n]?'':`<p>Effectif hors barème. Répartition automatique en deux groupes. Les mieux classés de chaque tableau sont exemptés du premier tour si nécessaire.</p>`}
  <section id="preview"></section>
  ${ties?'<p>En cas d’égalité complète, un seul tirage au sort fixe l’ordre des ex æquo pour les tableaux et les repêchages.</p>':''}
  </div><button class="primary" id="launch">Lancer les phases finales</button>`)
  const launch=view.querySelector('#launch'), box=view.querySelector('#preview')
    const [p,h]=plan
    const group=(title,start,end)=>`<h3>${title} · ${end-start}</h3><p>Places ${start+1} à ${end} · ${rows.slice(start,end).map(r=>name(r.id)).join(', ')}</p>`
    box.innerHTML=group(labels[0],0,p)+(h?group(labels[1],p,p+h):'')+group(labels[2],p+h,n)+`<p><strong>${explication(plan)}</strong></p>`
    launch.onclick=()=>{
      if(!beforePhase('Avant lancement des phases finales'))return
      state.finals=creerFinales(melange(rows).sort(compare).map(r=>r.id))
      currentTree=0
      persist();finales()
    }
}
function drawTree(f,tree){
  const board=view.querySelector('#board')
  if(tree.attente){
    board.innerHTML=`<div class="card plan"><h3>En attente du Principal</h3><p>${explication(f.plan)}</p><p>Équipes déjà qualifiées · ${tree.attente.map(name).join(', ')}</p><button>Voir le Principal</button></div>`
    board.querySelector('button').onclick=()=>{currentTree=0;finales()}
    return
  }
  const rounds=branches(tree),last=rounds.at(-1),final=last.length===1
  const first=tree===f.trees[0]&&rounds.length===1
  const limit=but(last), terrains=terrainsFinales(f),inputs=[]
  const suivant=first&&tree.special?(last.length+f.plan[3])/2:last.length/2
  function duel(m,editable,target){
    function line(id,k){
      if(id==null)return '<div class="muted">Qualification directe</div>'
      if(m.b!=null)inputs.push({m,k})
      const won=m.b==null||termine(m,target)&&vainqueur(m)===id
      return `<div class="${won?'won':''}">${name(id)}${m.b==null?'':`<input aria-label="Score de ${name(id)}" inputmode="numeric" maxlength="2" placeholder="–" value="${m[k]??''}" ${editable?'':'disabled'}>`}</div>`
    }
    const label=terrains.has(m)?`<strong class="terrain">Terrain ${terrains.get(m)}</strong>`:''
    return '<div class="slot"><div class="duel">'+label+line(m.a,'x')+line(m.b,'y')+'</div></div>'
  }
  let html=rounds.map((games,i)=>{
    const special=tree.special&&i===0
    return `<section class="stage ${i>(tree.special?1:0)?'incoming':''} ${games===last||special?'':'linked'}"><h3>${special?'Premier tour':titre(games.length)} · ${but(games)} pts</h3>${games.map(m=>duel(m,games===last,but(games))).join('')}</section>`
  }).join('')
  for(let n=suivant;n>=1;n/=2){
    html+=`<section class="stage future"><h3>${titre(n)} · ${n===1?15:13} pts</h3>${'<div class="slot"><div class="duel"><div>À tirer</div><div>À tirer</div></div></div>'.repeat(n)}</section>`
  }
  board.innerHTML=`<p>Élimination directe · Nouveau tirage à chaque tour · Victoire à ${limit} points.</p>
  ${tree===f.trees[0]?'<p>'+explication(f.plan)+'</p>':''}
  <div id="result"></div><div class="bracket">${html}</div><div class="actions">
  <button class="primary" id="advance"></button>
  ${rounds.length>1?'<button id="undo">Annuler le dernier tirage</button>':''}</div>`
  const next=board.querySelector('#advance')
  function status(){
    const ready=last.every(m=>m.b==null||termine(m,limit))
    next.hidden=final
    next.disabled=!ready
    next.textContent=first&&f.plan[4]?'Tirer le tour suivant et la Consolante':final?'':'Tirage · '+titre(suivant)
    const saved=repeches(f)
    const info=saved.length?`<p>Repêchage en ${f.plan[3]?'Principal':'Consolante'} · <strong>${saved.map(name).join(', ')}</strong></p>`:''
    board.querySelector('#result').innerHTML=info+(ready&&final?`<div class="champ">🏆 ${tree.title} · ${name(vainqueur(last[0]))}</div>`:'')
  }
  board.querySelectorAll('input').forEach((field,i)=>{
    const {m,k}=inputs[i]
    field.onfocus=()=>field.select()
    field.oninput=()=>{
      if(!/^\d{0,2}$/.test(field.value)||+field.value>limit){
        field.value=m[k]??''
        field.setCustomValidity('Score attendu entre 0 et '+limit+'.')
        field.reportValidity()
        return
      }
      field.setCustomValidity('')
      m[k]=field.value===''?null:+field.value
      const winner=termine(m,limit)?vainqueur(m):null
      const lines=field.closest('.duel').querySelectorAll('div')
      lines[0].classList.toggle('won',winner===m.a)
      lines[1].classList.toggle('won',winner===m.b)
      persist();status();updateArchive(f)
    }
  })
  next.onclick=()=>{
    if(!beforePhase(tree.title+' · Avant tirage · '+titre(suivant)))return
    avancer(f,tree);persist();finales()
  }
  const undo=board.querySelector('#undo')
  if(undo)undo.onclick=()=>{
    if(!confirm(transfert(f,tree)?'Effacer ce tour du Principal et toute la Consolante, y compris les résultats des repêchés ?':'Effacer le dernier tour de ce tableau et ses scores ?'))return
    if(!beforePhase(tree.title+' · Avant annulation du dernier tour'))return
    annulerTour(f,tree)
    persist();finales()
  }
  status()
  const wrap=board.querySelector('.bracket')
  wrap.scrollLeft=Math.max(0,(rounds.length-1)*264+260-wrap.clientWidth)
}
