const assert=require('node:assert/strict')
const {classement,recompenses,tirage}=require('../src/js/tournoi.js')
const teams=Array(5).fill('')
const tours=tirage(5)
const awards=()=>recompenses(classement(teams,tours),tours)
assert.equal(awards(),null)
for(const m of tours.flat()){
  // La première équipe bat tout le monde, la dernière perd tout.
  const loser=Math.max(m.a,m.b)
  const score=Math.min(m.a,m.b)===0?[0,0,0,12,12][loser]:7
  m.x=m.a===loser?score:13
  m.y=m.b===loser?score:13
}
assert.deepEqual(awards(),{
  wins:{value:4,ids:[0]},attack:{value:52,ids:[0]},defense:{value:24,ids:[0]},
  fanny:{value:2,ids:[0]},suspense:{value:2,ids:[0]},last:{value:5,ids:[4]}
})
delete tours.at(-1)[0].x
assert.equal(awards(),null)
for(const m of tours.flat()){
  m.x=(m.b-m.a+5)%5<=2?13:7
  m.y=20-m.x
}
assert.deepEqual(awards().last,{value:1,ids:[0,1,2,3,4]})
assert.equal(awards().wins.ids.length,5)
assert.equal(awards().fanny.value,0)
assert.equal(awards().suspense.value,0)
console.log('Récompenses des qualifications OK')
