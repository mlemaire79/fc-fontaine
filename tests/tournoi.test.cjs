const assert=require('node:assert/strict')
const {
  tirage, classement, creerFinales, avancer, annulerTour, branches,
  vainqueur, termine, repeches, terrainsFinales, terrainsCentraux
}=require('../src/js/tournoi.js')
for(let n=5;n<=300;n++){
  const opponents=Array.from({length:n},()=>new Set())
  for(const tour of tirage(n)){
    const used=new Set()
    for(const {a,b} of tour){
      assert(a!==b&&!used.has(a)&&!used.has(b))
      used.add(a).add(b)
      opponents[a].add(b)
      opponents[b].add(a)
    }
  }
  assert(opponents.every(s=>s.size===4))
}
const games=[[{a:0,b:1,x:13,y:7},{a:2,b:3,x:13,y:7},{a:4,b:5,x:13,y:1},{a:1,b:2,x:3,y:3}]]
assert.deepEqual(classement(Array(6).fill(''),games).map(r=>r.id),[4,0,2,1,3,5])
console.log('OK')
assert(!termine({x:12,y:10}))
assert(!termine({x:13,y:10},15))
assert(termine({x:14,y:15},15))
assert(!termine({x:15,y:15},15))
assert(!termine({x:15,y:14}))
const entrants=tour=>tour.flatMap(m=>m.b==null?[m.a]:[m.a,m.b]).sort((a,b)=>a-b)
const repartitions={16:[8,8],18:[10,8],20:[16,4],22:[16,6],24:[8,8,8],26:[10,8,8],32:[16,16],40:[16,8,16],48:[16,16,16],64:[32,32]}
for(let n=5;n<=200;n++){
  const ids=Array.from({length:n},(_,i)=>i)
  const f=creerFinales(ids)
  const groupes=f.trees.map(t=>t.attente||entrants(t.rounds[0]))
  assert.deepEqual(groupes.flat(),ids)
  assert.deepEqual(groupes.map(g=>g.length),repartitions[n]||[Math.ceil(n/2),Math.floor(n/2)])
  const centre=terrainsCentraux(Math.floor(n/2))
  const premier=terrainsFinales(f)
  assert.equal(new Set(premier.values()).size,premier.size)
  const main=f.trees[0],depart=main.rounds[0]
  if([18,20,22,26].includes(n)){
    assert.equal(depart.length,n===18||n===26?5:8)
    avancer(f,main)
    assert.equal(main.rounds.length,1)
    depart.forEach((m,i)=>{m.x=i;m.y=13})
    const count={18:3,20:4,22:2,26:3}[n]
    const meilleurs=depart.map(m=>m.a).sort((a,b)=>a-b).slice(0,count)
    assert.deepEqual(repeches(f),meilleurs)
    avancer(f,main)
    const cible=f.plan[4]?f.trees.at(-1).rounds[0]:main.rounds[1]
    assert.equal(cible.length,4)
    assert(meilleurs.every(id=>entrants(cible).includes(id)))
    annulerTour(f,main)
    if(f.plan[4])assert(f.trees.at(-1).attente)
  }
  for(const tree of f.trees){
    while(tree.rounds.at(-1).length>1){
      tree.rounds.at(-1).forEach(m=>{if(m.b!=null){m.x=13;m.y=2}})
      avancer(f,tree)
    }
    const rounds=branches(tree).slice(tree.special?1:0)
    rounds.slice(1).forEach((r,i)=>assert.deepEqual(r.flatMap(m=>[m.a,m.b]),rounds[i].map(vainqueur)))
  }
  const courts=terrainsFinales(f),owners=new Map()
  for(const [m,id] of premier)assert.equal(courts.get(m),id)
  f.trees.forEach((t,index)=>{
    assert.equal(courts.get(t.rounds.at(-1)[0]),centre[index])
    for(const tour of t.rounds.slice(index===0&&f.plan[4]?1:0)){
      const used=new Set()
      for(const m of tour){
        if(m.b==null){assert(!courts.has(m));continue}
        const id=courts.get(m)
        assert(centre.includes(id)&&!used.has(id))
        used.add(id)
        assert(!owners.has(id)||owners.get(id)===t)
        owners.set(id,t)
      }
    }
  })
}
console.log('Répartitions, repêchages, branches et terrains OK')
