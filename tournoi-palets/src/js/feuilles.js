function feuillesMatchs(section,slips){
  section.innerHTML=`<div class="line"><h3>Feuilles de match vierges</h3><output aria-live="polite"></output></div>
    <form>
      <label>Nombre de fiches
        <input name="count" type="number" min="1" max="6000" step="1" required value="6">
      </label>
      <button class="primary">Imprimer les fiches</button>
    </form>
    <p>Une fiche par match, 6 fiches à découper par page A4. Tous les champs sont à remplir à la main.</p>`
  const form=section.querySelector('form'),count=form.elements.count
  function update(){
    const pages=Math.ceil(count.valueAsNumber/6)
    section.querySelector('output').textContent=count.validity.valid?pages+' page'+(pages>1?'s':'')+' A4':''
  }
  count.oninput=update
  update()
  form.onsubmit=e=>{
    e.preventDefault()
    const slip=`<article>
      <header>FC Fontaine-le-Comte · Palet</header>
      <div>Terrain n° <span></span> Heure <span></span></div>
      <div>Type de match <span></span></div>
      <div>Équipe 1 <span></span> Score <i></i></div>
      <div>Équipe 2 <span></span> Score <i></i></div>
    </article>`
    const n=count.valueAsNumber
    slips.innerHTML=Array.from({length:Math.ceil(n/6)},(_,i)=>
      '<section>'+slip.repeat(Math.min(6,n-i*6))+'</section>').join('')
    window.print()
  }
}
