function updateArchive(f){
  const area=document.querySelector('#archive')
  const finished=f.trees.every(tree=>{
    const last=tree.rounds.at(-1)
    return last?.length===1&&termine(last[0],15)
  })
  if(!finished){area.replaceChildren();return}
  if(area.firstChild)return
  if(!state.eventDate){
    const today=new Date()
    state.eventDate=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10)
    persist()
  }
  area.innerHTML=`<form><div><b>Tournoi terminé</b>
    <p>Palmarès, classement, qualifications et phases finales</p></div>
    <label>Date du tournoi<input type="date" required min="1900-01-01" max="9999-12-31"></label>
    <button class="primary">Télécharger le PDF</button></form><p role="status"></p>`
  const field=area.querySelector('input'),button=area.querySelector('button')
  field.value=state.eventDate
  field.onchange=()=>{if(field.validity.valid){state.eventDate=field.value;persist()}}
  area.querySelector('form').onsubmit=async e=>{
    e.preventDefault()
    const message=area.querySelector('[role=status]')
    const date=field.value
    state.eventDate=date
    persist()
    button.disabled=true
    message.textContent='Préparation du PDF…'
    try{
      const data=await tournamentPdf(structuredClone(state))
      const link=document.createElement('a')
      link.href=URL.createObjectURL(new Blob([data],{type:'application/pdf'}))
      link.download='FCFC-Tournoi-de-palet-'+date+'.pdf'
      link.click()
      setTimeout(()=>URL.revokeObjectURL(link.href),60000)
      message.textContent='Téléchargement lancé · '+link.download
    }catch(error){
      console.error(error)
      message.textContent='Impossible de créer le PDF. Rechargez la page et réessayez.'
    }finally{button.disabled=false}
  }
}

async function tournamentPdf({teams,tours,hours,eventDate,finals:f}){
  const {PDFDocument,StandardFonts,rgb}=PDFLib
  const doc=await PDFDocument.create()
  const regular=await doc.embedFont(StandardFonts.Helvetica)
  const bold=await doc.embedFont(StandardFonts.HelveticaBold)
  const italic=await doc.embedFont(StandardFonts.HelveticaBoldOblique)
  const club='FC Fontaine-le-Comte'
  const date=new Date(eventDate+'T12:00:00').toLocaleDateString('fr-FR',{dateStyle:'long'})
  doc.setTitle('Tournoi de palet · '+date+' · '+club)
  doc.setAuthor(club)
  const logo=await doc.embedPng(clubLogoPNG)
  const W=595.28,H=841.89,L=32,B=W-2*L
  const ink='090e10',forest='004d34',green='51eb73',white='ffffff',grey='52675f'
  const accents=['177849','ad570e','ae3248']
  const tints=['c5edd6','ffdbad','ffcdd2']
  const labels=['Principal','Challenge Principal','Consolante']
  const team=id=>teams[id][0].trim()||'Équipe '+(id+1)
  const players=id=>teams[id].slice(1).join('  &  ')
  const courts=terrainsFinales(f)
  const color=hex=>rgb(...hex.match(/../g).map(s=>parseInt(s,16)/255))
  let page
  function rect(x,y,w,h,fill){
    page.drawRectangle({x,y:H-y-h,width:w,height:h,color:color(fill)})
  }
  // Texte sélectionnable. Pour les caractères absents d’Helvetica, utiliser la police du navigateur.
  const images=[]
  function text(value,x,y,size,font=regular,fill=ink,max=B,align='left'){
    const s=String(value).normalize('NFC').replace(/\s+/g,' ').trim()
    if(!s)return
    let width
    try{width=font.widthOfTextAtSize(s,size)}
    catch{
      const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
      const face=(font===regular?'':'bold ')+'64px Arial'
      ctx.font=face
      canvas.width=Math.ceil(ctx.measureText(s).width)+4
      canvas.height=90
      ctx.font=face
      ctx.fillStyle='#'+fill
      ctx.fillText(s,1,69)
      const scale=Math.min(size/64,max/canvas.width),w=canvas.width*scale
      const target=page,offset=align==='right'?w:align==='center'?w/2:0
      images.push(doc.embedPng(canvas.toDataURL()).then(image=>target.drawImage(image,{x:x-offset,y:H-y-21*scale,width:w,height:90*scale})))
      return
    }
    if(width>max){size*=max/width;width=max}
    const offset=align==='right'?width:align==='center'?width/2:0
    page.drawText(s,{x:x-offset,y:H-y,font,size,color:color(fill)})
  }
  function banner(height){
    rect(0,0,W,height,ink)
    page.drawSvgPath(`M 402 0 L 596 0 L 596 ${height} L ${402-height*.41} ${height} Z`,{x:0,y:H,color:color(forest)})
    page.drawSvgPath(`M 570 0 h 12 l ${-height*.41} ${height} h -12 Z`,{x:0,y:H,color:color(ink)})
    const h=height*.81,w=h*logo.width/logo.height
    page.drawImage(logo,{x:W-56-w,y:H-height*.90,width:w,height:h})
    rect(L,height-4,66,4,green)
  }
  function sheet(section,title){
    page=doc.addPage([W,H])
    banner(90)
    text(club.toUpperCase()+'   /   '+section,L,30,10,bold,green,355)
    text(title,L,66,26,italic,white,326)
  }

  // Couverture et palmarès
  page=doc.addPage([W,H])
  rect(0,0,W,H,ink)
  banner(188)
  text(club.toUpperCase(),L,40,13,bold,white)
  text('TOURNOI DE',L,91,40,bold,white)
  text('PALET',L,140,51,italic,green)
  text(date.toUpperCase(),L,169,13,bold,white)
  const matches=tours.flat().length+f.trees.reduce((n,t)=>n+t.rounds.flat().filter(m=>m.b!=null).length,0)
  ;[[teams.length,'DOUBLETTES'],[matches,'MATCHS JOUÉS'],[f.trees.length,'FINALES']].forEach(([n,label],i)=>{
    const x=L+i*B/3
    rect(x,210,B/3-4,66,'142d24')
    text(n,x+13,242,24,bold,green)
    text(label,x+13,261,10,bold,white)
  })
  text('PALMARÈS',L,323,25,italic,white)
  f.trees.forEach((tree,i)=>{
    const m=tree.rounds.at(-1)[0],winner=vainqueur(m),loser=m.a===winner?m.b:m.a
    const y=343+i*(f.trees.length===2?205:146)
    const h=f.trees.length===2?185:132
    rect(L,y,B,h,'14201e')
    rect(L,y,5,h,['51eb73','ffaf51','ff7186'][labels.indexOf(tree.title)])
    text(tree.title.toUpperCase(),L+18,y+24,11,bold,'bcebd2')
    text(team(winner),L+18,y+h*.46,24,bold,white,B-140)
    text(players(winner),L+18,y+h*.46+21,13,regular,white,B-140)
    text('Finaliste  ·  '+team(loser),L+18,y+h-16,11,regular,'cadbd3',B-40)
    text('15 – '+Math.min(m.x,m.y),W-L-16,y+h*.50,23,bold,green,97,'right')
  })

  // Classement ordonné selon le départage mémorisé au tirage.
  const ranked=new Map(classement(teams,tours).map(row=>[row.id,row]))
  const [p,h]=f.plan
  let rank=1
  const perPage=Math.ceil(teams.length/Math.ceil(teams.length/20))
  f.ids.forEach((id,i)=>{
    const index=i%perPage
    if(!index){
      sheet('QUALIFICATIONS','CLASSEMENT GÉNÉRAL')
      let x=L
      groupesClassement(f.plan).forEach(([,label],j)=>{
        if(!f.plan[j])return
        rect(x,109,9,9,accents[j])
        text(label+' · '+f.plan[j],x+15,117,10,bold)
        x+=j===1?184:130
      })
      rect(L,132,B,26,forest)
      text('RANG',L+6,149,9,bold,white)
      text('ÉQUIPE ET JOUEURS',L+44,149,9,bold,white)
      ;['JOUÉS','VICT.','DIFF.','POUR','CONTRE'].forEach((label,j)=>text(label,349+j*47,149,9,bold,white,44,'center'))
      text('Répartition avant repêchage · Les équipes à égalité partagent le même rang.',L,797,9,regular,grey)
    }
    const row=ranked.get(id),zone=i<p?0:i<p+h?1:2,y=158+index*31
    if(i&&compare(row,ranked.get(f.ids[i-1])))rank=i+1
    rect(L,y,B,30,tints[zone])
    rect(L,y,3,30,accents[zone])
    text(rank,L+20,y+19,11,bold,accents[zone],30,'center')
    text(team(id),L+44,y+13,11,bold,ink,240)
    text(players(id),L+44,y+25,9,regular,grey,240)
    ;[row.j,row.v,row.d>0?'+'+row.d:row.d,row.p,row.c].forEach((v,j)=>text(v,349+j*47,y+19,11,j===1?bold:regular,ink,44,'center'))
  })

  // Garder les tours ensemble quand ils tiennent sur une page.
  function results(title,groups,finals=false){
    let y=Infinity
    const limit=finals?713:790
    function newPage(){
      sheet(finals?'PHASES FINALES':'QUALIFICATIONS',title.toUpperCase())
      text('TERRAIN',L+5,114,9,bold,grey)
      text('ÉQUIPE A',260,114,9,bold,grey,100,'right')
      text('SCORE',329,114,9,bold,grey,70,'center')
      text('ÉQUIPE B',391,114,9,bold,grey)
      y=125
    }
    const rowHeight=finals?25:19
    const capacity=Math.floor((limit-125-30)/rowHeight)
    for(const {label,games,fields} of groups){
      const size=Math.ceil(games.length/Math.ceil(games.length/capacity))
      for(let start=0;start<games.length;start+=size){
        const part=games.slice(start,start+size)
        if(y+27+part.length*rowHeight>limit)newPage()
        rect(L,y,B,24,forest)
        text(label+(start?'  (suite)':''),L+9,y+16,11,bold,white,B-95)
        const played=games.filter(m=>m.b!=null).length
        text(played+(played===1?' match':' matchs'),W-L-9,y+16,9,regular,white,70,'right')
        y+=25
        part.forEach((m,j)=>{
          const win=vainqueur(m),base=y+rowHeight/2+3.5
          rect(L,y,B,rowHeight-1,j%2?'f0f5f2':'e4efe9')
          text(fields.get(m)??'—',L+25,base,10,bold,grey,40,'center')
          text(team(m.a),277,base,10,win===m.a?bold:regular,win===m.a?forest:ink,187,'right')
          if(m.b==null){
            text('Exemption',380,base,10,italic,grey)
          }else{
            rect(295,y+1,68,rowHeight-3,'c3e9d1')
            text(m.x+'  –  '+m.y,329,base,11,bold,ink,65,'center')
            text(team(m.b),381,base,10,win===m.b?bold:regular,win===m.b?forest:ink,175)
          }
          y+=rowHeight
        })
        y+=9
      }
    }
  }
  results('Matchs de qualification',tours.map((games,i)=>{
    const fields=terrainsQualification(teams.length,games.length)
    return {label:'Tour '+(i+1)+(hours[i]?'   /   '+hours[i]:''),games,fields:new Map(games.map((m,j)=>[m,fields[j]]))}
  }))
  const saved=repeches(f)
  for(const tree of f.trees){
    const gamesByRound=tree.rounds.map((games,i)=>({
      label:tree.special&&i===0?'Premier tour':titre(games.length),games,fields:courts
    }))
    results(tree.title,gamesByRound,true)
    const win=vainqueur(tree.rounds.at(-1)[0])
    rect(L,724,B,59,'0c2e22')
    rect(L,724,4,59,green)
    text('VAINQUEURS',L+15,746,10,bold,green)
    text(team(win),L+115,748,17,bold,white,B-135)
    text(players(win),L+115,768,11,regular,white,B-135)
    if(saved.length&&tree.title===(f.plan[3]?'Principal':'Consolante')){
      text('Équipes repêchées  ·  '+saved.map(team).join('  /  '),L,801,10,bold,forest,B)
    }
  }
  const pages=doc.getPages()
  pages.forEach((item,i)=>{
    page=item
    rect(L,810,B,1,i?'c7d6cf':'335246')
    text(club+'   /   '+date,L,828,9,bold,i?grey:white)
    text((i+1)+'   /   '+pages.length,W-L,828,9,bold,i?forest:green,70,'right')
  })
  await Promise.all(images)
  return doc.save()
}
