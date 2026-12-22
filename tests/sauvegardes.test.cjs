const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const source=['tournoi','inscriptions','sauvegardes'].map(file=>
  fs.readFileSync(path.join(__dirname,'../src/js',file+'.js'),'utf8')).join('\n')
const {tirage,classement,creerFinales,avancer,checkBackup,snapshot}=Function('module',source+';return {tirage,classement,creerFinales,avancer,checkBackup,snapshot}')()
const wrap=d=>JSON.parse(JSON.stringify(snapshot(d,'Test')))
function verify(d){
  const copy=wrap(d)
  assert.deepEqual(checkBackup(copy),d)
}
for(const n of [5,8,16,18,20,22,24,26,37,48,64]){
  const teams=Array.from({length:n},(_,i)=>['Équipe '+i,'Lou','Sam'])
  const d={teams,hours:[null,'13:00'],tours:[],helpers:[{person:'Lou',roles:['Sono'],player:true}],
    plates:[{person:'Sam',quantity:2}],feeCents:1700,
    registrations:[{present:true,paid:true,method:'Carte',comment:'Été & test'}]}
  verify(d)
  d.lots=[{category:'challenge',place:1,label:'Panier',quantity:1},
    {category:'challenge',place:1,label:'Maillot',quantity:2}]
  verify(d)
  d.tours=tirage(n)
  d.tours[0][0].x=0
  verify(d)
  d.tours.flat().forEach((m,i)=>{m.x=13;m.y=i%13})
  const f=d.finals=creerFinales(classement(teams,d.tours).map(row=>row.id))
  verify(d)
  for(const tree of f.trees){
    while(tree.rounds.at(-1).length>1){
      tree.rounds.at(-1).forEach(m=>{if(m.b!=null){m.x=2;m.y=13}})
      verify(d)
      avancer(f,tree)
      verify(d)
    }
    Object.assign(tree.rounds.at(-1)[0],{x:15,y:14})
  }
  verify(d)
  for(const mutate of [
    b=>b.version=2,
    b=>b.data.teams.pop(),
    b=>b.data.tours[0][0].x=15,
    b=>b.data.finals.trees[0].rounds.at(-1)[0].a=n,
    b=>b.data.finals.trees[0].title='<script>',
    b=>b.data.registrations[0].method='Inconnu',
    b=>b.data.lots[0].place=4,
    b=>b.data.lots[0].label=' ',
    b=>b.data.lots[0].category='autre',
    b=>b.data.lots[0].quantity=0,
    b=>b.data.plates[0].quantity=-1
  ]){
    const b=wrap(d)
    mutate(b)
    assert.throws(()=>checkBackup(b))
  }
}
console.log('Sauvegardes et contrôles des fichiers OK')
