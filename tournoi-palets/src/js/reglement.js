document.querySelector('tbody').innerHTML=Object.entries(formats).map(([n,[p,h,c,r,s]])=>
  `<tr><td>${n}</td><td>${p}</td><td>${h||'—'}</td><td>${c}</td><td>${r?r+' en Principal':s?s+' en Consolante':'Aucun'}</td></tr>`).join('')
document.querySelector('#cas').innerHTML=[18,20,22].map(n=>`<p><strong>${n===18?'18 ou 26':n} équipes</strong> · ${explication(formats[n])}</p>`).join('')
