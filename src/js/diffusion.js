// Le choix du deuxième écran reste indépendant de la navigation de l’organisateur.
{
  const openButton=document.querySelector('#openScreen')
  const closeButton=document.querySelector('#stopScreen')
  const mode=document.querySelector('#displayMode')
  const picker=document.querySelector('#roundPicker')
  const choice=document.querySelector('#displayRound')
  const treePicker=document.querySelector('#treePicker')
  const treeChoice=document.querySelector('#displayTree')
  const connection=document.querySelector('#connection')
  const targetOrigin=location.origin==='null'?'*':location.origin
  const publicUrl='public.html?v=palmares-5'
  let screenWindow=null,previousOptions='',ready=false,refreshing=false
  let selected=0,treeTitle='Principal'
  try{
    const settings=JSON.parse(sessionStorage.getItem('fcfc-display'))
    if(settings){mode.value=settings.mode;selected=settings.selected;treeTitle=settings.treeTitle||'Principal'}
  }catch{}
  function update(){
    const choices=tours.map((_,i)=>`<option value="${i}">${i+1}${state.hours[i]?' · '+escapeText(state.hours[i]):''}</option>`).join('')
    if(choices!==previousOptions){
      previousOptions=choices
      choice.innerHTML=choices
      if(!tours[selected])selected=0
      choice.value=selected
    }
    const completed=teams.length>0&&tours.flat().filter(m=>termine(m)).length===teams.length*2
    mode.querySelector('[value=awards]').disabled=!completed
    if(!completed&&mode.value==='awards')mode.value='games'
    const finals=state.finals?.plan?state.finals:null
    mode.querySelector('[value=finals]').disabled=!finals
    mode.querySelector('[value=bracket]').disabled=!finals
    mode.querySelector('[value=brackets]').disabled=!finals
    if(!finals&&['finals','bracket','brackets'].includes(mode.value))mode.value='games'
    treePicker.hidden=mode.value!=='bracket'
    const titles=finals?.trees.map(t=>t.title)||[]
    if(!titles.includes(treeTitle))treeTitle='Principal'
    if(treeChoice.dataset.titles!==titles.join('|')){
      treeChoice.dataset.titles=titles.join('|')
      treeChoice.replaceChildren(...titles.map(t=>new Option(t,t)))
    }
    treeChoice.value=treeTitle
    picker.hidden=!tours.length||!['auto','games'].includes(mode.value)
    if(!ready||!screenWindow||screenWindow.closed)return
    // Seules les données sportives nécessaires à l'affichage sont transmises.
    screenWindow.postMessage({type:'fcfc-display',mode:mode.value,selected,treeTitle,
      names:teams.map((team,i)=>team[0].trim()||'Équipe '+(i+1)),
      hours:state.hours,tours,finals},targetOrigin)
  }
  function status(text,connected){
    connection.textContent=text
    closeButton.hidden=!connected
    openButton.textContent=connected?'▣ Voir l’écran public':'▣ Ouvrir l’écran public'
    layoutMatches()
  }
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||!e.source)return
    if(e.data!=='fcfc-ready')return
    if(screenWindow&&!screenWindow.closed&&screenWindow!==e.source)return
    if(e.source.opener!==window)return
    screenWindow=e.source
    // Une fenêtre restée ouverte sur la version précédente ignore le mode arbre.
    if(screenWindow.fcfcDisplayVersion!=='palmares-5'){
      ready=false
      if(refreshing){
        status('Écran incompatible. Fermez puis rouvrez l’écran public.',true)
        return
      }
      refreshing=true
      status('Actualisation de l’écran…',true)
      screenWindow.location.replace(new URL(publicUrl,location.href).href)
      return
    }
    refreshing=false
    ready=true
    status('● Connecté',true)
    update()
  })
  openButton.onclick=()=>{
    if(screenWindow&&!screenWindow.closed){update();screenWindow.focus();return}
    ready=false
    refreshing=false
    // Chrome peut refuser le plein écran dans une fenêtre de type popup.
    screenWindow=window.open(publicUrl,'fcfc-public')
    if(!screenWindow)status('Autorisez les fenêtres pop-up dans Chrome.',false)
    else status('Ouverture…',true)
  }
  closeButton.onclick=()=>{
    screenWindow?.close()
    screenWindow=null
    status('',false)
  }
  setInterval(()=>{
    if(screenWindow?.closed){screenWindow=null;status('',false)}
  },1000)
  mode.onchange=choice.onchange=treeChoice.onchange=()=>{
    treeTitle=treeChoice.value
    selected=Number(choice.value)
    update()
    try{sessionStorage.setItem('fcfc-display',JSON.stringify({mode:mode.value,selected,treeTitle}))}catch{}
    layoutMatches()
  }
  window.addEventListener('tournament-update',update)
  update()
  layoutMatches()
}
