function visitorChoice(x){
 const choice=new Map([['original','Original sans restauration'],['restore','Restauration seule'],['colorize','Restauration et colorisation']]).get(x.requestedVersion)
 if(!choice)return x.hasRestoration?'Choix non enregistré · Copie restaurée disponible':'Choix non enregistré'
 if(x.requestedVersion!=='original'&&!x.hasRestoration)return choice+' · Copie IA indisponible pour le moment'
 return choice
}
const $=s=>document.querySelector(s),filter=$('select'),msg=$('nav [role=status]'),zoom=$('dialog')
zoom.querySelector('button').onclick=()=>zoom.close()
const auth=$('#auth'),panel=$('#panel'),notice=$('#notice'),logout=$('#logout')
const api='/api/validation?op='
const target=location.hash.slice(1)
function show(connected){
 panel.hidden=logout.hidden=!connected;auth.hidden=connected
 if(!connected){zoom.close();zoom.querySelector('img').removeAttribute('src');$('main').replaceChildren()}
}
const post=(op,body)=>fetch(api+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
$('#back').onclick=()=>{$('#request').hidden=false;$('#login').hidden=true;notice.textContent=''}
for(const op of ['request','login']){
 const form=$('#'+op)
 form.onsubmit=async e=>{
  e.preventDefault()
  const button=form.querySelector('button')
  button.disabled=true;notice.textContent='Vérification…'
  try{
   const r=await post(op,op==='request'?{email:$('#email').value}:{code:$('#code').value})
   if(r.status===401){notice.textContent='Code invalide ou expiré. Vérifie le dernier code reçu.';return}
   if(!r.ok)throw Error()
   if(op==='request'){
    form.hidden=true;$('#login').hidden=false;$('#code').value='';$('#code').focus()
    notice.textContent='Si cette adresse est autorisée, tu recevras un code valable 10 minutes. Attends 90 secondes avant une nouvelle demande.'
   }else{$('#back').click();form.reset();await load(true)}
  }catch{notice.textContent='Connexion indisponible. Réessaie dans un instant.'}
  finally{button.disabled=false}
 }
}
logout.onclick=async()=>{
 try{if(![204,401].includes((await post('logout',{})).status))throw Error();location.replace('/validation.html')}
 catch{msg.textContent='Déconnexion non confirmée. Réessaie.'}
}
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
async function load(first=false){
 msg.textContent='Chargement…'
 try{
 const r=await fetch(api+'list',{cache:'no-store'})
 if(r.status===401){show(false);return}
 if(!r.ok)throw Error()
 const all=await r.json()
 if(location.search==='?suivi=temoins'){location.replace('/suivi-temoins.html');return}
 show(true)
 const selected=first===true&&all.find(x=>x.id===target)
 if(selected)filter.value=selected.status
 const rows=all.filter(x=>!filter.value||x.status===filter.value)
 $('main').replaceChildren()
 msg.textContent=rows.length+' sur '+all.length+(rows.length?'':' · Aucune photo dans cette sélection')
 for(const x of rows){
 const el=$('template').content.firstElementChild.cloneNode(true),find=s=>el.querySelector(s),img=find('img'),input=find('textarea')
 el.id=x.id
 x.countryLabel=x.countryName||new Intl.DisplayNames(['fr'],{type:'region'}).of(x.country)
 img.loading='lazy'
 img.src=api+'original&id='+x.id;img.onclick=()=>{zoom.querySelector('img').src=img.src;zoom.showModal()}
 img.onkeydown=e=>{if(e.key==='Enter')img.click()}
 find('.visitor-choice span').textContent=visitorChoice(x)
 let restored=false
 if(x.hasRestoration){
  const pair=document.createElement('div')
  pair.className='versions'
  img.replaceWith(pair)
  const copy=img.cloneNode()
  copy.src=api+'ia&id='+x.id
  copy.alt='Version restaurée par IA'
  copy.onclick=()=>{zoom.querySelector('img').src=copy.src;zoom.showModal()}
  copy.onkeydown=e=>{if(e.key==='Enter')copy.click()}
  for(const [image,title,useAI] of [[img,'Publier l’original',false],[copy,'Publier la restauration IA',true]]){
   const block=document.createElement('div'), label=document.createElement('label'),radio=document.createElement('input')
   radio.type='radio';radio.name='version-'+x.id
   radio.checked=useAI===!!x.restored
   radio.onchange=()=>{restored=useAI;feedback.textContent='Version à publier modifiée'}
   label.append(radio,' '+title);block.append(image,label);pair.append(block)
  }
  restored=!!x.restored
 }
 find('small').textContent=[x.status||'en attente',new Date(x.date).toLocaleDateString('fr-FR')].join(' · ')
 find('h2').textContent=[x.countryLabel,x.city,x.period].filter(Boolean).join(' · ')||x.place
 find('strong').textContent=x.ok?'✓ Publication autorisée':'Accord manquant'
 find('.city').value=x.city||''
 find(".period").value=x.period||"";input.value=x.caption||'';find('.family').value=x.familyName||''
 const feedback=document.createElement('p')
 feedback.setAttribute('role','status')
 feedback.style.cssText='color:#285744;font-weight:600;margin-bottom:0'
 find('section').append(feedback)
 el.oninput=()=>{feedback.textContent='Modifications non enregistrées'}
 const buttons=el.querySelectorAll('footer button')
 buttons[0].disabled=!x.ok
 if(x.status==='validée')buttons[0].textContent='Mettre à jour'
 buttons[1].hidden=x.status==='écartée';buttons[2].hidden=!x.status||x.status==='en attente'
 buttons.forEach((b,i)=>b.onclick=async()=>{
 const status=['validée','écartée','en attente'][i]
 try{
 if(x.status==='validée'&&i&&!confirm('Retirer cette photo de la photothèque et des deux diaporamas de l’accueil ?'))return
 const fields=el.querySelectorAll('input,textarea,footer button')
 fields.forEach(field=>field.disabled=true)
 feedback.textContent=i?'Enregistrement…':'Enregistrement et publication en cours…'
 let jpeg
 if(!i){
 const source=restored?el.querySelector('.versions div:last-child img'):img
 await source.decode()
 const c=document.createElement('canvas'),scale=Math.min(1,2200/Math.max(source.naturalWidth,source.naturalHeight))
 c.width=Math.max(1,Math.round(source.naturalWidth*scale));c.height=Math.max(1,Math.round(source.naturalHeight*scale))
 const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(source,0,0,c.width,c.height)
 for(const quality of [.9,.8,.68,.55]){
  jpeg=c.toDataURL('image/jpeg',quality)
  if(jpeg.length<=4200000)break
 }
 }
 const r=await post('decision',{id:x.id,rev:x.rev,status,restored,city:find('.city').value.trim(),period:find('.period').value.trim(),caption:input.value.trim(),familyName:find('.family').value.trim(),jpeg})
 if(r.status===401){show(false);notice.textContent='Session expirée. Reconnecte-toi.';return}
 if(r.status===409){feedback.textContent='Cette fiche a changé. Actualise la liste avant de réessayer.';return}
 if(!r.ok)throw Error()
 x.rev=(await r.json()).rev;x.status=status
 try{localStorage.setItem('mizrahim-gallery-change',String(Date.now()))}catch{}
 const info=i===0?'✓ Photo publiée dans la photothèque.':i===1?'Photo écartée.':'Photo remise en attente.'
 msg.textContent=feedback.textContent=info
 if(filter.value&&filter.value!==status){el.remove();msg.textContent+=' · '+$('main').children.length+' restante(s)'}
 else{
  buttons[0].textContent=i===0?'Mettre à jour':'Valider la photo'
  buttons[1].hidden=i===1;buttons[2].hidden=i===2
  find('small').textContent=status+' · '+new Date(x.date).toLocaleDateString('fr-FR')
  find('h2').textContent=[x.countryLabel,find('.city').value,find('.period').value].filter(Boolean).join(' · ')
 }
 }catch{feedback.textContent='Enregistrement non confirmé. Ta saisie est conservée. Réessaie.'}finally{
 el.querySelectorAll('input,textarea,footer button').forEach(field=>field.disabled=false)
 buttons[0].disabled=!x.ok
 }
 })
 $('main').append(el)
 }
 if(selected)document.getElementById(target)?.scrollIntoView()
 }catch{
 const error='Chargement impossible. Actualise la page.'
 if(panel.hidden){show(false);notice.textContent=error}else msg.textContent=error
 }
}
filter.onchange=load;$('#refresh').onclick=load;load(true)
