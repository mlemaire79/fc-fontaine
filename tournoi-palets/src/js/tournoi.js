function melange(list) {
  const ids = list.slice()
  for(let i=ids.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[ids[i],ids[j]]=[ids[j],ids[i]]
  }
  return ids
}
function tirage(n) {
  if (n < 5) throw Error('Minimum 5 équipes')
  const ids=melange(Array.from({length:n}, (_,i)=>i))
  if(n%2) ids.push(null)
  const repos=[], tours=[]
  for(let r=0;r<4;r++){
    const matchs=[]
    for(let i=0;i<ids.length/2;i++){
      const a=ids[i], b=ids[ids.length-1-i]
      if(a===null || b===null) repos.push(a??b)
      else matchs.push({a,b})
    }
    tours.push(matchs)
    ids.splice(1,0,ids.pop())
  }
  // Pour cinq équipes, les deux paires de repos peuvent déjà s'être rencontrées.
  if(repos.length){
    const deja=(a,b)=>tours.some(t=>t.some(m=>m.a===a&&m.b===b||m.a===b&&m.b===a))
    for(let i=1;i<4;i++){
      const [a,b]=repos.filter((_,k)=>k!==0&&k!==i)
      if(!deja(a,b)&&!deja(repos[0],repos[i])){
        tours.push([{a,b},{a:repos[0],b:repos[i]}])
        return tours
      }
    }
    throw Error('Tirage impossible')
  }
  return tours
}
function classement(teams,tours){
  const rows=teams.map((_,id)=>({id,j:0,v:0,p:0,c:0,d:0}))
  for(const {a,b,x,y} of tours.flat()){
    if(!termine({x,y})) continue
    for(const [id,p,c] of [[a,x,y],[b,y,x]]){
      const row=rows[id]
      row.j++
      if(p>c) row.v++
      row.p+=p
      row.c+=c
      row.d+=p-c
    }
  }
  return rows.sort(compare)
}
function compare(a,b){return b.v-a.v||b.d-a.d||b.p-a.p||a.c-b.c}

function recompenses(rows,tours){
  if(!rows.length||rows.some(r=>r.j!==4))return null
  const fanny=Array(rows.length).fill(0), suspense=Array(rows.length).fill(0)
  for(const m of tours.flat()){
    if(!termine(m))continue
    const score=Math.min(m.x,m.y)
    if(score===0)fanny[vainqueur(m)]++
    if(score===12)suspense[vainqueur(m)]++
  }
  function record(metric,extreme=Math.max){
    const value=extreme(...rows.map(metric))
    return {value,ids:rows.filter(r=>metric(r)===value).map(r=>r.id)}
  }
  const last=rows.filter(r=>compare(r,rows.at(-1))===0)
  return {
    wins:record(r=>r.v), attack:record(r=>r.p), defense:record(r=>r.c,Math.min),
    fanny:record(r=>fanny[r.id]), suspense:record(r=>suspense[r.id]),
    last:{value:rows.length-last.length+1,ids:last.map(r=>r.id)}
  }
}

function paires(ids){
  const pool=melange(ids), games=[]
  while(pool.length) games.push({a:pool.pop(),b:pool.pop()})
  return games
}
function vainqueur(m){
  if(m.b==null)return m.a
  if(m.x==null||m.y==null||m.x===m.y)return null
  return m.x>m.y?m.a:m.b
}
function tableau(title,ids){
  const size=2**Math.ceil(Math.log2(ids.length))
  const exempt=size-ids.length
  const matchs=paires(ids.slice(exempt))
  const directs=ids.slice(0,exempt).map(a=>({a}))
  return {title,rounds:[melange([...matchs,...directs])]}
}
// Aligner chaque branche sur les adversaires réellement tirés au tour suivant.
function branches(tree){
  const rounds=tree.rounds.slice(tree.special?1:0)
  for(let i=rounds.length-2;i>=0;i--){
    const byWinner=new Map(rounds[i].map(m=>[vainqueur(m),m]))
    rounds[i]=rounds[i+1].flatMap(m=>[byWinner.get(m.a),byWinner.get(m.b)])
  }
  return tree.special?[tree.rounds[0],...rounds]:rounds
}
// Principal, Challenge Principal, Consolante, repêchés en Principal, en Consolante.
const formats={
  16:[8,0,8,0,0],
  18:[10,0,8,3,0],
  20:[16,0,4,0,4],
  22:[16,0,6,0,2],
  24:[8,8,8,0,0],
  26:[10,8,8,3,0],
  32:[16,0,16,0,0],
  40:[16,8,16,0,0],
  48:[16,16,16,0,0],
  64:[32,0,32,0,0]
}
function explication([p,h,c,r,s]){
  if(r)return `Les ${p} équipes du Principal jouent le premier tour. Les ${r} perdants les mieux classés en qualifications rejoignent les ${p/2} vainqueurs en Principal.`
  if(s)return `Les ${s} perdants les mieux classés du premier tour du Principal rejoignent les ${c} équipes de Consolante avant son premier tirage.`
  return 'Aucun repêchage.'
}
function terrainsCentraux(total){
  const centre=(total+1)/2
  return Array.from({length:total},(_,i)=>i+1).sort((a,b)=>Math.abs(a-centre)-Math.abs(b-centre))
}
function termine(m,but=13){
  return Number.isInteger(m.x)&&Number.isInteger(m.y)&&Math.min(m.x,m.y)>=0&&
    Math.max(m.x,m.y)===but&&m.x!==m.y
}
function groupesClassement([p,h,c]){
  return [
    ['principal','Principal',p],
    ['challenge','Challenge Principal',h],
    ['consolante','Non qualifiées (Consolante)',c]
  ]
}
function formatTournoi(n){
  return formats[n]||[Math.ceil(n/2),0,Math.floor(n/2),0,0]
}
function creerFinales(ids){
  const plan=formatTournoi(ids.length)
  const [p,h,c,r,s]=plan
  const top=ids.slice(0,p),bas=ids.slice(-c)
  const principal=r?{title:'Principal',special:true,rounds:[paires(top)]}:tableau('Principal',top)
  const trees=[principal]
  if(h)trees.push(tableau('Challenge Principal',ids.slice(p,p+h)))
  trees.push(s?{title:'Consolante',attente:bas,rounds:[]}:tableau('Consolante',bas))
  return {ids,plan,trees}
}
function repeches(f){
  const tour=f.trees[0].rounds[0]
  if(!tour.every(m=>m.b==null||termine(m)))return []
  const perdants=new Set(tour.filter(m=>m.b!=null).map(m=>m.x>m.y?m.b:m.a))
  return f.ids.filter(id=>perdants.has(id)).slice(0,f.plan[3]+f.plan[4])
}
function avancer(f,tree){
  const tour=tree.rounds.at(-1)
  if(!tour||tour.length<2||!tour.every(m=>m.b==null||termine(m)))return
  const ids=tour.map(vainqueur)
  if(tree===f.trees[0]&&tree.rounds.length===1){
    const sauves=repeches(f)
    if(f.plan[3])ids.push(...sauves)
    if(f.plan[4]){
      const bas=f.trees.at(-1).attente
      f.trees[f.trees.length-1]=tableau('Consolante',[...sauves,...bas])
    }
  }
  tree.rounds.push(paires(ids))
}
function transfert(f,tree){
  return tree===f.trees[0]&&tree.rounds.length===2&&f.plan[4]>0
}
function annulerTour(f,tree){
  if(tree.rounds.length<2)return
  if(transfert(f,tree))f.trees[f.trees.length-1]={title:'Consolante',attente:f.ids.slice(-f.plan[2]),rounds:[]}
  tree.rounds.pop()
}
function but(tour){return tour.length===1?15:13}
// Les créneaux sont entrelacés du centre vers les bords pour chaque tableau.
// Après un transfert, les perdants ont libéré leurs terrains du premier tour.
function terrainsFinales(f){
  const terrains=new Map(),ordre=terrainsCentraux(Math.floor(f.ids.length/2))
  for(const tree of f.trees){
    tree.rounds.forEach((tour,i)=>{
      const apres=f.plan[4]&&(tree===f.trees.at(-1)||tree===f.trees[0]&&i>0)
      const capacites=f.trees.map((t,j)=>{
        if(f.plan[4]&&j===0&&apres)return f.plan[0]/4
        if(f.plan[4]&&j===f.trees.length-1&&!apres)return 0
        if(t.attente)return 0
        const first=t.rounds[0]
        return Math.max(first.filter(m=>m.b!=null).length,Math.floor(first.length/2))
      })
      let rang=0
      for(const match of tour){
        if(match.b==null)continue
        const pos=capacites.reduce((sum,n,j)=>sum+Math.min(n,rang)+(j<f.trees.indexOf(tree)&&n>rang?1:0),0)
        terrains.set(match,ordre[pos])
        rang++
      }
    })
  }
  return terrains
}
function terrainsQualification(n,count){
  return terrainsCentraux(Math.floor(n/2)).slice(0,count).sort((a,b)=>a-b)
}

// Exposer les règles aux tests Node.js sans dépendance côté navigateur.
if(typeof module!=='undefined' && module.exports){
  module.exports={
    tirage, classement, recompenses, creerFinales, avancer, annulerTour, branches,
    vainqueur, termine, repeches, terrainsFinales, terrainsCentraux
  }
}
