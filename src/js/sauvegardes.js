// Les fichiers contiennent uniquement le tournoi sélectionné, jamais l’historique.
const historyKey='fcfc-palet-sauvegardes-1'
const historyLimit=30
function snapshot(data,label){
  return {format:'fcfc-palet',version:1,savedAt:new Date().toISOString(),label,data}
}
function checkBackup(file){
  function check(condition){
    if(!condition)throw Error('Sauvegarde incomplète ou incohérente. Le tournoi actuel est conservé.')
  }
  if(file?.format!=='fcfc-palet'||file.version!==1)throw Error('Format non reconnu. Sélectionnez un fichier JSON exporté par le site.')
  const string=v=>typeof v==='string'
  const flag=v=>v===undefined||typeof v==='boolean'
  const list=(v,test)=>Array.isArray(v)&&v.every(test)
  const amount=v=>Number.isSafeInteger(v)&&v>=0
  check(string(file.savedAt)&&Number.isFinite(Date.parse(file.savedAt))&&string(file.label))
  const d=file.data
  check(d&&list(d.teams,t=>list(t,string)&&t.length===3)&&d.teams.length>=5)
  const n=d.teams.length
  check(flag(d.listMode)&&flag(d.prefilled))
  check(list(d.hours,h=>h===null||string(h)&&(!h||/^([01]\d|2[0-3]):[0-5]\d$/.test(h))))
  check(d.eventDate===undefined||string(d.eventDate)&&/^\d{4}-\d{2}-\d{2}$/.test(d.eventDate)&&Number.isFinite(Date.parse(d.eventDate)))
  check(d.feeCents==null||amount(d.feeCents))
  check(list(d.registrations??[],r=>r&&typeof r==='object'&&!Array.isArray(r)&&flag(r.present)&&flag(r.paid)
    &&(r.comment===undefined||string(r.comment))&&[undefined,'',...paymentMethods].includes(r.method)))
  check((d.registrations?.length??0)<=n)
  check(list(d.helpers??[],h=>h&&string(h.person)&&flag(h.player)&&list(h.roles??[],string)))
  check(list(d.plates??[],p=>p&&string(p.person)&&(p.quantity==null||amount(p.quantity))))
  check(list(d.lots??[],lot=>lot&&['principal','challenge','consolante'].includes(lot.category)
    &&[1,2,3].includes(lot.place)&&string(lot.label)&&lot.label.trim()&&amount(lot.quantity)&&lot.quantity>0))
  const validId=id=>amount(id)&&id<n
  function match(m,limit,bye=false){
    check(m&&validId(m.a))
    if(bye&&m.b===undefined){check(m.x==null&&m.y==null);return}
    check(validId(m.b)&&m.a!==m.b)
    check([m.x,m.y].every(v=>v==null||amount(v)&&v<=limit))
  }
  check(Array.isArray(d.tours)&&(!d.tours.length||d.tours.length===4+n%2))
  const opponents=d.teams.map(()=>new Set())
  d.tours.forEach((games,i)=>{
    check(Array.isArray(games)&&games.length===(i===4?2:Math.floor(n/2)))
    const used=new Set()
    for(const m of games){
      match(m,13)
      check(!used.has(m.a)&&!used.has(m.b)&&!opponents[m.a].has(m.b))
      used.add(m.a).add(m.b)
      opponents[m.a].add(m.b)
      opponents[m.b].add(m.a)
    }
  })
  if(d.tours.length)check(opponents.every(ids=>ids.size===4))
  const f=d.finals
  if(f===undefined)return d
  check(f&&d.tours.length&&d.tours.flat().every(m=>termine(m)))
  check(list(f.ids,validId)&&f.ids.length===n&&new Set(f.ids).size===n)
  const results=new Map(classement(d.teams,d.tours).map(row=>[row.id,row]))
  check(f.ids.every((id,i)=>!i||compare(results.get(f.ids[i-1]),results.get(id))<=0))
  const plan=formatTournoi(n)
  check(JSON.stringify(f.plan)===JSON.stringify(plan))
  const [p,h,c,r,s]=plan
  const titles=h?['Principal','Challenge Principal','Consolante']:['Principal','Consolante']
  check(Array.isArray(f.trees)&&f.trees.length===titles.length)
  // Reconstituer les participants attendus sans refaire de tirage aléatoire.
  f.trees.forEach((tree,index)=>{
    check(tree&&tree.title===titles[index]&&Array.isArray(tree.rounds))
    const special=index===0&&r>0
    check((tree.special??false)===special)
    let ids=index===0?f.ids.slice(0,p):index===titles.length-1?f.ids.slice(-c):f.ids.slice(p,p+h)
    if(s&&index===titles.length-1){
      if(f.trees[0].rounds.length===1){
        check(!tree.rounds.length&&JSON.stringify(tree.attente)===JSON.stringify(ids))
        return
      }
      ids=[...repeches(f),...ids]
    }
    check(tree.attente===undefined&&tree.rounds.length)
    tree.rounds.forEach((games,i)=>{
      const exempt=special&&!i?0:2**Math.ceil(Math.log2(ids.length))-ids.length
      check(ids.length>=2&&Array.isArray(games)&&games.length===(ids.length+exempt)/2)
      const pending=new Set(ids),direct=new Set(ids.slice(0,exempt))
      for(const m of games){
        match(m,but(games),true)
        check(pending.delete(m.a))
        if(m.b===undefined)check(direct.delete(m.a))
        else check(pending.delete(m.b))
      }
      check(!pending.size&&!direct.size)
      if(i+1<tree.rounds.length){
        check(games.every(m=>m.b===undefined||termine(m,but(games))))
        ids=games.map(vainqueur)
        if(special&&!i)ids.push(...repeches(f))
      }
    })
  })
  return d
}

function savedVersions(){
  const versions=JSON.parse(localStorage.getItem(historyKey)||'[]')
  if(!Array.isArray(versions))throw Error('Historique illisible')
  return versions
}
function checkpoint(label){
  const versions=[snapshot(state,label),...savedVersions()].slice(0,historyLimit)
  // Conserver les plus récentes si le navigateur limite l’espace disponible.
  while(versions.length){
    try{
      localStorage.setItem(historyKey,JSON.stringify(versions))
      return
    }catch(error){
      if(error.name!=='QuotaExceededError')throw error
      versions.pop()
    }
  }
  throw Error('Espace insuffisant')
}
function beforePhase(label){
  try{checkpoint(label);return true}
  catch{
    return confirm('Copie automatique impossible. Annulez pour exporter un JSON depuis Accueil ou confirmez pour continuer sans copie.')
  }
}
function exportBackup(file){
  const link=document.createElement('a')
  link.download='FCFC-'+file.savedAt.slice(0,19).replaceAll(':','-')+'Z-'+file.data.teams.length+'-equipes.json'
  link.href=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}))
  link.click()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}

function backupPanel(){
  view.insertAdjacentHTML('beforeend',`<section class="card backups">
    <h3>Sauvegardes de secours</h3>
    <p>Le fichier contient tout le tournoi, y compris les noms, commentaires et paiements. Gardez une copie privée sur un autre appareil ou une clé USB.</p>
    <div class="actions">
      <button class="primary" id="exportJson">Télécharger le JSON</button>
      <button id="importJson">Importer un fichier</button>
      <input id="backupFile" type="file" accept=".json,application/json" hidden>
      <button id="saveVersion">Créer une copie locale</button>
    </div>
    <p role="status" id="backupStatus"></p>
    <details><summary>Historique sur cet appareil</summary>
      <p>Jusqu’à ${historyLimit} copies selon l’espace disponible. Les plus anciennes sont remplacées en premier.</p>
      <div id="versions"></div>
    </details>
  </section>`)
  const panel=view.querySelector('.backups')
  const message=text=>{panel.querySelector('#backupStatus').textContent=text}
  const input=panel.querySelector('#backupFile')
  function description(file){
    const d=file.data
    const date=new Date(file.savedAt).toLocaleString('fr-FR')
    const stage=d.finals?'Phases finales':d.tours.length?'Qualifications':'Inscriptions'
    const count=d.tours.flat().filter(m=>termine(m)).length
    return `${date} · ${d.teams.length} équipes · ${stage} · ${count}/${d.teams.length*2} qualifications`
  }
  function restore(file){
    let replacement
    try{replacement=checkBackup(file)}
    catch(error){message(error.message);return}
    if(!confirm(`Restaurer ce tournoi ?\n\n${description(file)}\n\nLes données actuelles seront remplacées, y compris les bénévoles et les paiements. Une copie locale sera conservée avant le remplacement.`))return
    try{
      checkpoint('Avant restauration')
      localStorage.setItem(key,JSON.stringify(replacement))
    }catch{
      message('Restauration impossible. Vérifiez l’espace disponible et les autorisations de stockage. Le tournoi actuel est conservé.')
      return
    }
    state=replacement
    teams=state.teams
    tours=state.tours
    round=0
    currentTree=0
    render(5)
    window.dispatchEvent(new Event('tournament-update'))
    view.querySelector('#backupStatus').textContent='Tournoi restauré · '+description(file)
  }
  function history(){
    const box=panel.querySelector('#versions')
    box.replaceChildren()
    let records
    try{records=savedVersions()}catch{message('Historique local indisponible.');return}
    if(!records.length)box.textContent='Aucune copie locale pour le moment.'
    for(const file of records){
      const row=document.createElement('div')
      row.className='line'
      row.innerHTML='<div><b></b><p></p></div><button>Télécharger</button><button>Restaurer</button>'
      row.querySelector('b').textContent=file.label
      row.querySelector('p').textContent=description(file)
      const [download,load]=row.querySelectorAll('button')
      download.onclick=()=>exportBackup(file)
      load.onclick=()=>restore(file)
      box.append(row)
    }
  }
  panel.querySelector('#exportJson').onclick=()=>exportBackup(snapshot(state,'Export manuel'))
  panel.querySelector('#saveVersion').onclick=()=>{
    try{checkpoint('Copie manuelle')}
    catch{message('Copie impossible. Téléchargez le JSON pour conserver le tournoi.');return}
    history()
    panel.querySelector('details').open=true
    message('Copie enregistrée sur cet appareil.')
  }
  panel.querySelector('#importJson').onclick=()=>input.click()
  input.onchange=async()=>{
    const file=input.files[0]
    input.value=''
    if(!file)return
    let parsed
    try{parsed=JSON.parse(await file.text())}
    catch{message('Fichier JSON illisible. Le tournoi actuel est conservé.');return}
    if(panel.isConnected)restore(parsed)
  }
  panel.querySelector('details').ontoggle=e=>{if(e.target.open)history()}
}
