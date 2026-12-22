const paymentMethods=['Espèces','Carte','Chèque','HelloAsso']
const euros=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR'})

function parseFee(value){
  const match=value.trim().match(/^(\d+)(?:[,.](\d{0,2}))?$/)
  if(!match)return null
  const cents=Number(match[1])*100+Number((match[2]||'').padEnd(2,'0'))
  return Number.isSafeInteger(cents)?cents:null
}

function registrationTotals(entries,fee){
  const methods=new Map([...paymentMethods,'Non précisé'].map(method=>[method,0]))
  let present=0,paid=0
  for(const entry of entries){
    if(entry.present)present++
    if(!entry.paid)continue
    paid++
    const method=entry.method||'Non précisé'
    methods.set(method,methods.get(method)+1)
  }
  const amount=count=>fee==null?null:count*fee
  return {present,paid,methods,expected:amount(entries.length),received:amount(paid),due:amount(entries.length-paid)}
}

function registrationPanel(fee){
  return `<section class="card finance">
    <div class="line"><h3>Suivi des inscriptions</h3>
      <label>Tarif par équipe <input id="fee" type="text" inputmode="decimal" placeholder="À définir" aria-describedby="feeHelp" value="${fee==null?'':(fee/100).toFixed(2).replace('.',',')}"> €</label>
    </div>
    <p id="feeHelp">Le tarif s’applique à toutes les équipes, y compris celles déjà réglées.</p>
    <div id="balance" aria-live="polite"></div>
  </section>`
}

function registrationFields(entry,i){
  return `<div class="registration" role="group" aria-label="Inscription de l’équipe ${i+1}">
    <div class="checks">
      <label><input type="checkbox" name="present" ${entry.present?'checked':''}>Présente</label>
      <label><input type="checkbox" name="paid" ${entry.paid?'checked':''}>Inscription réglée</label>
    </div>
    <label>Moyen de paiement
      <select name="method">
        <option value="">Non précisé</option>
        ${paymentMethods.map(method=>`<option ${entry.method===method?'selected':''}>${method}</option>`).join('')}
      </select>
    </label>
    <label>Commentaire
      <textarea name="comment" rows="2" placeholder="Facultatif">${escapeText(entry.comment||'')}</textarea>
    </label>
  </div>`
}

function bindRegistrations(root,state,save){
  const fee=root.querySelector('#fee')
  const help=root.querySelector('#feeHelp')
  const hint=help.textContent
  const balance=root.querySelector('#balance')
  const entries=state.registrations
  function update(){
    const price=fee.validity.valid?state.feeCents:null
    const totals=registrationTotals(entries,price)
    const money=cents=>cents==null?'—':euros.format(cents/100)
    const metrics=[
      ['Présentes',totals.present+' / '+entries.length],
      ['Réglées',totals.paid+' / '+entries.length],
      ['Total attendu',money(totals.expected)],
      ['Encaissé',money(totals.received)],
      ['Reste à encaisser',money(totals.due)]
    ]
    balance.innerHTML=`<div class="metrics">${metrics.map(([label,value])=>
      `<div>${label}<strong>${value}</strong></div>`).join('')}</div>
      <div class="payments">${[...totals.methods].map(([method,count])=>
        `<div>${method} (${count}) <b>${money(price==null?null:count*price)}</b></div>`).join('')}</div>`
  }
  fee.oninput=()=>{
    const price=parseFee(fee.value)
    const invalid=price===null&&fee.value.trim()!==''
    const error='Saisissez un montant positif ou nul avec deux décimales maximum. Le tarif précédent reste enregistré.'
    fee.setCustomValidity(invalid?error:'')
    help.textContent=invalid?error:hint
    if(!invalid){
      state.feeCents=price
      save()
    }
    update()
  }
  fee.onblur=()=>{
    if(!fee.validity.valid){fee.setCustomValidity('');help.textContent=hint}
    fee.value=state.feeCents==null?'':(state.feeCents/100).toFixed(2).replace('.',',')
    update()
  }
  root.querySelectorAll('.registration').forEach((group,i)=>{
    group.oninput=e=>{
      const field=e.target
      entries[i][field.name]=field.type==='checkbox'?field.checked:field.value
      if(field.name!=='comment')update()
      save()
    }
  })
  update()
}

if(typeof module!=='undefined'&&module.exports)module.exports={parseFee,registrationTotals}
