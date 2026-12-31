function officeLogin(){location.replace('/back-office.html')}
;(()=>{
 const form=document.querySelector('#login'),notice=document.querySelector('#notice')
 const view=new URLSearchParams(location.search).get('vue')
 const send=(op,body)=>fetch('/api/validation?op='+op,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
 const tabs='BroadcastChannel' in window?new BroadcastChannel('mizrahim-admin'):null
 if(tabs)tabs.onmessage=()=>officeLogin()
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 document.addEventListener('click',async e=>{
  if(!e.target.closest('#logout'))return
  try{
   const r=await send('logout',{})
   if(![204,401].includes(r.status))throw Error()
   tabs?.postMessage('logout')
   officeLogin()
  }catch{(document.querySelector('#service')||notice).textContent='Déconnexion non confirmée. Réessayez.'}
 })
 function openOffice(){
  notice.textContent=''
  form.hidden=true
  const spaces=new Map([
   ['photos',['Validation des photos','/validation.js?v=admin2']],
   ['temoins',['Gestion des témoins','/suivi-temoins.js?v=admin4']],
   ['statistiques',['Statistiques','/statistiques.js?v=1']]
  ])
  if(!spaces.has(view)){
   document.querySelector('h1').textContent='Choisissez votre espace'
   document.querySelector('#menu').hidden=false
   document.querySelector('#logout').hidden=false
   return
  }
  const template=document.getElementById(view)
  document.getElementById('portal-style').remove()
  const header=document.querySelector('.office')
  header.querySelector('.home').hidden=false
  header.querySelector('.tools').hidden=false
  header.querySelector('[href="?vue='+view+'"]').setAttribute('aria-current','page')
  document.body.replaceChildren(header,template.content.cloneNode(true))
  document.title=spaces.get(view)[0]+' · MIZRAHIM'
  const script=document.createElement('script')
  script.src=spaces.get(view)[1]
  script.onerror=()=>{document.querySelector('#service').textContent='Chargement impossible. Actualisez la page.'}
  document.body.append(script)
 }
 form.onsubmit=async e=>{
  e.preventDefault()
  const field=form.querySelector('input'),button=form.querySelector('button')
  button.disabled=true
  notice.textContent='Connexion…'
  try{
   const r=await send('login',{password:field.value})
   field.value=''
   if(r.status===401){notice.textContent='Mot de passe incorrect.';field.focus();return}
   if(r.status===429){notice.textContent='Trop de tentatives. Réessayez dans dix minutes.';return}
   if(r.status!==204)throw Error()
   openOffice()
  }catch{notice.textContent='Connexion indisponible. Réessayez.'}
  finally{button.disabled=false}
 }
 send('session').then(r=>{
  if(r.status===204)return openOffice()
  if(r.status!==401)throw Error()
  notice.textContent=''
  form.hidden=false
 }).catch(()=>{notice.textContent='Connexion indisponible. Actualisez la page.'})
})()
