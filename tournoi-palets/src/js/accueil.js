function dashboardStats(data){
  const {teams,tours,registrations=[],helpers=[],plates=[],finals}=data
  const count=teams.length
  const entries=teams.map((_,i)=>registrations[i]||{})
  const totals=registrationTotals(entries,data.feeCents)
  const rounds=tours.map(games=>({
    played:games.filter(m=>termine(m)).length,total:games.length
  }))
  const played=rounds.reduce((sum,r)=>sum+r.played,0)
  const total=count*2
  const remaining=finals?.plan?finals.trees.map(tree=>{
    const last=tree.rounds.at(-1)
    return last?last.filter(m=>m.b!=null&&!termine(m,but(last))).length:0
  }):[]
  const finished=!!remaining.length&&finals.trees.every((tree,i)=>
    tree.rounds.at(-1)?.length===1&&!remaining[i])
  return {
    count,...totals,players:teams.reduce((sum,t)=>sum+t.slice(1).filter(s=>s.trim()).length,0),
    helpers:helpers.filter(h=>h.person.trim()).length,
    plates:plates.reduce((sum,item)=>sum+(item.quantity||0),0),
    needed:Math.floor(count/2),rounds,played,total,
    percent:Math.floor(100*played/total),remaining,finished
  }
}

function accueil(){
  const stats=dashboardStats(state)
  const {count,present,paid,received,plates,needed,played,total,percent,rounds}=stats
  const stage=stats.finished?'Tournoi terminé':state.finals?'Phases finales':
    played===total?'Qualifications terminées':tours.length?'Qualifications':'Inscriptions'
  const metrics=[
    ['Équipes inscrites',count,0],['Équipes présentes',present+' / '+count,0],
    ['Joueurs',stats.players,0],['Bénévoles',stats.helpers,4],
    ['Inscriptions réglées',paid+' / '+count,0],
    ['Recettes des inscriptions',received==null?'Tarif à définir':euros.format(received/100),0],
    ['Plaques disponibles',plates,4],['Plaques nécessaires',needed,4]
  ]
  const alerts=[]
  const missing=needed-plates
  if(missing>0)alerts.push(['plates',missing===1?'Il manque 1 plaque.':`Il manque ${missing} plaques.`,'Gérer les plaques'])
  const absent=count-present
  if(absent)alerts.push(['present',absent===1?'1 équipe sans présence confirmée.':`${absent} équipes sans présence confirmée.`,'Pointer les équipes'])
  const next=rounds.findIndex(r=>r.played<r.total)
  if(next>=0)alerts.push(['scores',total-played===1?'1 score de qualification à compléter.':`${total-played} scores de qualification à compléter.`,'Saisir · Tour '+(next+1)])
  stats.remaining.forEach((n,i)=>{
    if(n)alerts.push(['final-'+i,`${state.finals.trees[i].title} · ${n} score${n>1?'s':''} à compléter.`,'Saisir les scores'])
  })
  view.innerHTML=`<div class="line"><h2>Tableau de bord</h2><span>${stage}</span></div>
    <div class="overview">${metrics.map(([label,value,target])=>`<button data-target="${target}">${label}<strong>${value}</strong></button>`).join('')}</div>
    <section class="card overview-progress">
      <div class="line"><h3>Qualifications</h3><b>${played} / ${total} matchs terminés</b><strong>${percent} %</strong></div>
      <progress aria-label="Progression des qualifications" max="${total}" value="${played}"></progress>
      <div class="rounds">${rounds.map((r,i)=>`<button data-round="${i}">Tour ${i+1} <b>${r.played} / ${r.total}</b></button>`).join('')}
      ${!rounds.length?'<button data-target="0">Préparer le tirage →</button>':''}
      ${played===total?'<button data-target="3">Phases finales →</button>':''}</div>
    </section>
    <section class="card priorities"><h3>Points à vérifier</h3>
      ${alerts.map(([action,message,label])=>`<div class="line"><div>${message}</div><button data-action="${action}">${label} →</button></div>`).join('')||'<p>Aucune alerte en cours.</p>'}
    </section>`
  backupPanel()
  view.querySelectorAll('[data-target]').forEach(button=>button.onclick=()=>render(Number(button.dataset.target)))
  function showRound(index){
    round=index
    render(1)
    const field=view.querySelector('.match:not(.done) input:placeholder-shown, .match:not(.done) input:first-of-type')
    if(field&&state.listMode)field.scrollIntoView({block:'center'})
  }
  view.querySelectorAll('[data-round]').forEach(button=>button.onclick=()=>showRound(Number(button.dataset.round)))
  view.querySelectorAll('[data-action]').forEach(button=>button.onclick=()=>{
    const action=button.dataset.action
    if(action==='scores')return showRound(next)
    if(action.startsWith('final-')){
      currentTree=Number(action.split('-')[1])
      return render(3)
    }
    const platesAction=action==='plates'
    render(platesAction?4:0)
    const field=view.querySelector(platesAction?'#plates input[name=person]':'input[name=present]:not(:checked)')
    field?.scrollIntoView({block:'center'})
    field?.focus({preventScroll:true})
  })
}
