const assert=require('node:assert/strict')
const {parseFee,registrationTotals}=require('../src/js/inscriptions.js')
for(const [input,expected] of [['',null],['0',0],['0,05',5],['15',1500],['18.5',1850],['20,99',2099],['-1',null],['12,456',null],['NaN',null]]){
  assert.equal(parseFee(input),expected)
}
const entries=[
  {present:true,paid:true,method:'Carte'},
  {present:true,paid:false,method:'Chèque'},
  {paid:true,method:'HelloAsso'},
  {paid:true},
  {}
]
const t=registrationTotals(entries,1550)
assert.equal(t.present,2)
assert.equal(t.paid,3)
assert.equal(t.expected,7750)
assert.equal(t.received,4650)
assert.equal(t.due,3100)
assert.deepEqual([...t.methods.values()],[0,1,0,1,1])
assert.equal(registrationTotals(entries,null).received,null)
assert.equal(registrationTotals(entries,0).received,0)
entries.splice(0,1)
assert.equal(registrationTotals(entries,1500).received,3000)
console.log('Présences et paiements OK')
