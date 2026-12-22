const assert=require('node:assert/strict')
const source=require('node:fs').readFileSync(__dirname+'/../src/js/feuilles.js','utf8')
let prints=0
const init=Function('window',source+';return feuillesMatchs')({print(){prints++}})
const count={validity:{valid:true},valueAsNumber:6}
const form={elements:{count}},output={},slips={}
init({querySelector:key=>key==='form'?form:output},slips)
assert.equal(output.textContent,'1 page A4')
for(const n of [1,6,7,12,25]){
  count.valueAsNumber=n
  count.oninput()
  form.onsubmit({preventDefault(){}})
  const pages=slips.innerHTML.match(/<section>.*?<\/section>/gs)
  assert.equal(pages.length,Math.ceil(n/6))
  const cards=slips.innerHTML.match(/<article>.*?<\/article>/gs)
  assert.equal(cards.length,n)
  assert.equal(new Set(cards).size,1)
  assert.equal(cards[0].match(/<i><\/i>/g).length,2)
}
assert.equal(prints,5)
console.log('Fiches vierges OK')
