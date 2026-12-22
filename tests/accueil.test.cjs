const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const source=['tournoi','inscriptions','accueil'].map(file=>
  fs.readFileSync(path.join(__dirname,'../src/js',file+'.js'),'utf8')).join('\n')
const {dashboardStats,tirage,creerFinales}=Function('module',source+';return {dashboardStats,tirage,creerFinales}')()
const teams=Array.from({length:48},(_,i)=>['Club '+i,'Lou','Sam'])
const data={teams,tours:tirage(48),feeCents:2000,
  registrations:teams.map((_,i)=>({present:i<46,paid:i<44})),
  helpers:Array.from({length:12},()=>({person:'Sam'})),plates:[{quantity:20},{quantity:6}]}
data.tours.flat().slice(0,72).forEach(m=>{m.x=13;m.y=9})
const s=dashboardStats(data)
assert.deepEqual([s.count,s.present,s.players,s.paid,s.received,s.helpers,s.plates,s.needed,s.played,s.total,s.percent],
 [48,46,96,44,88000,12,26,24,72,96,75])
assert.equal(s.rounds[3].played,0)
const initial=dashboardStats({teams:teams.slice(0,37),tours:[]})
assert.equal(initial.needed,18)
assert.equal(initial.received,null)
assert.equal(initial.percent,0)
data.finals=creerFinales(Array.from({length:20},(_,i)=>i))
assert.deepEqual(dashboardStats(data).remaining,[8,0])
console.log('Tableau de bord OK')
