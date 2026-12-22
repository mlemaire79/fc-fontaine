function organisation(){
  const roles=['Buvette','Sono','Restauration']
  view.innerHTML=`<h2>Organisation du tournoi</h2>
    <div class="organisation"><section class="card" id="print-matches"></section>
    <section class="card" id="helpers"></section>
    <section class="card" id="plates"></section>
    <section class="card" id="lots"></section></div>
    <div id="slips"></div>`
  feuillesMatchs(view.querySelector('#print-matches'),view.querySelector('#slips'))

  function total(n,word){return n+' '+word+(n>1?'s':'')}
  function list(key,isHelper){
    // Ignorer les lignes vides laissées par l’ancien formulaire.
    const items=state[key]=(state[key]||[]).filter(item=>
      item.person.trim()||item.quantity||item.roles?.length||item.player)
    const section=view.querySelector('#'+key)
    const title=isHelper?'Bénévoles':'Plaques de jeu'
    const addLabel=isHelper?'＋ Ajouter un bénévole':'＋ Ajouter un apport'
    section.innerHTML=`<div class="line"><h3>${title}</h3><output aria-live="polite"></output></div>
      <form>
        <input name="person" required pattern=".*\\S.*" type="text" aria-label="${isHelper?'Nom du bénévole':'Personne qui apporte les plaques'}" placeholder="Prénom et nom">
        ${isHelper?`<div class="roles">${roles.map(role=>`<label><input type="checkbox" name="role" value="${role}">${role}</label>`).join('')}
          <label><input type="checkbox" name="player">Joueur</label></div>`:
          '<label>Quantité <input name="quantity" required type="number" min="1" max="9007199254740991" step="1" inputmode="numeric" placeholder="1"></label>'}
        <button class="primary">${addLabel}</button><button type="button" hidden>Annuler</button>
      </form>
      <div class="scroll"><table aria-label="${title}"><thead><tr><th>N°</th><th>Nom</th>
        ${isHelper?'<th>Fonctions</th><th>Joueur</th>':'<th>Plaques</th>'}
        <th>Actions</th></tr></thead><tbody></tbody></table></div>`
    const form=section.querySelector('form'),fields=form.elements
    const submit=form.querySelector('.primary'),cancel=form.querySelector('[type=button]')
    const body=section.querySelector('tbody')
    let editing=null
    function draw(){
      const named=items.filter(item=>item.person.trim())
      section.querySelector('output').textContent=isHelper
        ?total(named.length,'bénévole')+' · '+total(named.filter(item=>item.player).length,'joueur')
        :total(items.reduce((sum,item)=>sum+(item.quantity||0),0),'plaque')+' · '+total(named.length,'personne')
      body.innerHTML=items.map((item,i)=>`<tr>
        <td>${i+1}</td><td><b>${escapeText(item.person)||'Nom à compléter'}</b></td>
        ${isHelper?`<td>${(item.roles??[]).map(escapeText).join(' · ')||'À définir'}</td><td>${item.player?'✓ Oui':'Non'}</td>`:
          `<td><strong>${item.quantity??'À préciser'}</strong></td>`}
        <td><button data-action="edit">Modifier</button> <button data-action="delete">Supprimer</button></td>
      </tr>`).join('')||`<tr><td colspan="${isHelper?5:4}" class="muted">${isHelper?'Aucun bénévole inscrit.':'Aucun apport enregistré.'}</td></tr>`
    }
    function reset(){
      editing=null
      form.reset()
      submit.textContent=addLabel
      cancel.hidden=true
    }
    cancel.onclick=reset
    form.onsubmit=e=>{
      e.preventDefault()
      const person=fields.person.value.trim()
      const item=isHelper?{person,roles:new FormData(form).getAll('role'),player:fields.player.checked}
        :{person,quantity:fields.quantity.valueAsNumber}
      if(editing)Object.assign(editing,item)
      else items.push(item)
      persist();draw();reset()
      fields.person.focus()
    }
    body.onclick=e=>{
      const button=e.target.closest('button')
      if(!button)return
      const index=button.closest('tr').sectionRowIndex
      const item=items[index]
      if(button.dataset.action==='delete'){
        if(!confirm('Supprimer cette ligne de la liste « '+title+' » ?'))return
        if(editing===item)reset()
        items.splice(index,1)
        persist();draw()
        return
      }
      editing=item
      fields.person.value=item.person
      if(isHelper){
        form.querySelectorAll('[name=role]').forEach(box=>box.checked=(item.roles??[]).includes(box.value))
        fields.player.checked=item.player
      }else fields.quantity.value=item.quantity??''
      submit.textContent='Enregistrer'
      cancel.hidden=false
      fields.person.focus()
    }
    draw()
  }
  list('helpers',true)
  list('plates',false)
  organiserLots(view.querySelector('#lots'))
}

function organiserLots(section){
  const lots=state.lots??=[]
  const plan=state.finals?.plan||formatTournoi(teams.length)
  const categories=groupesClassement(plan).filter(([, ,n])=>n)
    .map(([key,title,n])=>({key,title:key==='consolante'?'Consolante':title,places:Math.min(3,n)}))
  const medals=['🥇 1ʳᵉ','🥈 2ᵉ','🥉 3ᵉ']
  const active=lot=>categories.some(c=>c.key===lot.category&&lot.place<=c.places)
  section.innerHTML=`<div class="line"><h3>Lots des podiums</h3><output aria-live="polite"></output></div>
    <p>Indique la quantité pour la doublette entière. Tu peux ajouter plusieurs lots à la même place.</p>
    <form>
      <label>Tableau<select name="category">${categories.map(c=>`<option value="${c.key}">${c.title}</option>`).join('')}</select></label>
      <label>Place<select name="place"></select></label>
      <label class="lot-name">Lot<input name="label" required pattern=".*\\S.*" type="text" placeholder="Ex. Panier garni"></label>
      <label>Quantité<input name="quantity" required type="number" value="1" min="1" max="9007199254740991" step="1"></label>
      <button class="primary">＋ Ajouter un lot</button><button type="button" hidden>Annuler</button>
    </form>
    <div class="scroll"><table aria-label="Lots des podiums"><thead><tr><th>Place</th><th>Lot</th><th>Quantité</th><th>Actions</th></tr></thead><tbody></tbody></table></div>`
  const form=section.querySelector('form'),fields=form.elements
  const body=section.querySelector('tbody'),submit=form.querySelector('.primary'),cancel=form.querySelector('[type=button]')
  let editing=null
  function places(){
    const count=categories.find(c=>c.key===fields.category.value).places
    fields.place.innerHTML=medals.slice(0,count).map((text,i)=>`<option value="${i+1}">${text}</option>`).join('')
  }
  fields.category.onchange=places
  places()
  function row(lot){
    const origin=lot.category==='challenge'?'Challenge Principal':'Consolante'
    return `<tr data-index="${lots.indexOf(lot)}"><td>${medals[lot.place-1]}</td>
      <td><b>${escapeText(lot.label)}</b>${active(lot)?'':`<p>${origin}</p>`}</td><td>${lot.quantity}</td>
      <td><button data-action="edit">${active(lot)?'Modifier':'Réaffecter'}</button> <button data-action="delete">Supprimer</button></td></tr>`
  }
  function draw(){
    const assigned=lots.filter(active)
    const covered=new Set(assigned.map(lot=>lot.category+lot.place)).size
    const total=categories.reduce((n,c)=>n+c.places,0)
    const quantity=assigned.reduce((n,lot)=>n+lot.quantity,0)
    section.querySelector('output').textContent=quantity+' lot'+(quantity>1?'s':'')+' · '+covered+' / '+total+' places dotées'
    const pending=lots.filter(lot=>!active(lot))
    body.innerHTML=categories.map(({key,title,places})=>{
      let html=`<tr><th colspan="4" class="${key}">${title}</th></tr>`
      for(let place=1;place<=places;place++){
        const items=assigned.filter(lot=>lot.category===key&&lot.place===place)
        html+=items.map(row).join('')||`<tr><td>${medals[place-1]}</td><td class="muted">Aucun lot prévu</td><td>—</td>
          <td><button data-category="${key}" data-place="${place}">＋ Ajouter</button></td></tr>`
      }
      return html
    }).join('')+(pending.length?`<tr><th colspan="4">Hors format actuel · non comptabilisés</th></tr>${pending.map(row).join('')}`:'')
  }
  function reset(){
    editing=null
    fields.label.value=''
    fields.quantity.value=1
    submit.textContent='＋ Ajouter un lot'
    cancel.hidden=true
  }
  cancel.onclick=reset
  form.onsubmit=e=>{
    e.preventDefault()
    const item={category:fields.category.value,place:Number(fields.place.value),
      label:fields.label.value.trim(),quantity:fields.quantity.valueAsNumber}
    if(editing)Object.assign(editing,item)
    else lots.push(item)
    persist(false);draw();reset()
    fields.label.focus()
  }
  body.onclick=e=>{
    const button=e.target.closest('button')
    if(!button)return
    const index=button.closest('tr').dataset.index
    const lot=lots[index]
    if(button.dataset.action==='delete'){
      if(!confirm('Supprimer le lot « '+lot.label+' » ?'))return
      if(editing===lot)reset()
      lots.splice(index,1)
      persist(false);draw()
      return
    }
    reset()
    if(!lot||active(lot)){
      fields.category.value=lot?.category??button.dataset.category
      places()
      fields.place.value=lot?.place??button.dataset.place
    }
    if(lot){
      editing=lot
      fields.label.value=lot.label
      fields.quantity.value=lot.quantity
      submit.textContent='Enregistrer'
      cancel.hidden=false
    }
    fields.label.focus()
  }
  draw()
}
