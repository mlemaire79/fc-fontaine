function awardCards(awards,count,teamName){
  function card(icon,title,{value,ids},label,optional=false){
    const awarded=!optional||value>0
    return `<article><h3><span aria-hidden="true">${icon}</span> ${title}</h3>
      <small>${awarded?value+' ':''}${label}</small>
      <div>${awarded?ids.map(id=>`<b>${teamName(id)}</b>`).join(''):'Non attribué'}</div></article>`
  }
  const victories=n=>n===1?'victoire':'victoires'
  return `
      ${card('🥇','La doublette imbattable',awards.wins,victories(awards.wins.value))}
      ${card('🎯','Les snipers',awards.attack,'points marqués')}
      ${card('🧱','La muraille',awards.defense,awards.defense.value===1?'point encaissé':'points encaissés')}
      ${card('🍩','La fanny',awards.fanny,victories(awards.fanny.value)+' à 13–0',true)}
      ${card('🎬','Les rois du suspense',awards.suspense,victories(awards.suspense.value)+' à 13–12',true)}
      ${card('🥄','La cuillère de bois',awards.last,'/ '+count+' au classement')}`
}
