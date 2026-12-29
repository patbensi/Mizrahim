const $=s=>document.querySelector(s),api='/api/validation?op=',dialog=$('dialog')
const states=['À contacter','Contacté','Entretien prévu','Entretien réalisé','En attente','Classé']
const date=s=>new Date(s).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})
const clean=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
const local=location.hostname==='127.0.0.1'
$('#demo').hidden=!local
for(const s of states)for(const id of ['#filter','#status'])$(id).add(new Option(s,s))
let rows=[],current,loading=false,version=0
function add(parent,tag,value,cls){
 const el=document.createElement(tag)
 if(value!==undefined)el.textContent=value
 if(cls)el.className=cls
 parent.append(el);return el
}
function draw(){
 const body=$('tbody'),term=clean($('#search').value.trim()),filter=$('#filter').value
 body.replaceChildren()
 for(const row of rows){
  const d=row.data
  if(filter&&row.status!==filter)continue
  if(!clean([...Object.values(d),row.notes,row.next,row.status].join(' ')).includes(term))continue
  const tr=add(body,'tr'),td=add(tr,'td',date(row.date))
  if(!row.forwarded)add(td,'small','Envoi par e-mail à vérifier')
  if(row.ack)add(td,'small','Réponse envoyée · '+row.ack.language.toUpperCase())
  else if(row.language)add(td,'small','Réponse au contact à vérifier')
  const person=add(tr,'td')
  add(person,'button',d.prenom_temoin+' '+d.nom_temoin,'link').onclick=()=>openRow(row)
  add(person,'small',(d.annee_naissance_temoin?'Naissance en '+d.annee_naissance_temoin:d.age_temoin+' ans')+' · '+d.residence_actuelle)
  add(tr,'td',d.pays_exil||'—')
  add(add(tr,'td'),'span',row.status,'badge s'+states.indexOf(row.status))
  for(const key of ['notes','next'])add(tr,'td',row[key]||'—')
 }
 const n=body.children.length
 $('#count').textContent=n+' sur '+rows.length+' fiche'+(rows.length===1?'':'s')
 if(!n)add(add(body,'tr'),'td',rows.length?'Aucun résultat pour cette recherche.':'Aucune proposition reçue.').colSpan=6
}
let busy=false
function setBusy(value){
 busy=value
 for(const selector of ['#remove','#close','dialog .primary'])$(selector).disabled=value
}
dialog.oncancel=e=>{if(busy)e.preventDefault()}
$('#remove').onclick=async()=>{
 if(busy||!current)return
 const {id,rev,data}=current
 if(!confirm('Supprimer la fiche de '+data.prenom_temoin+' '+data.nom_temoin+' et ses commentaires du tableau ? Cette action ne peut pas être annulée dans le tableau.'))return
 setBusy(true)
 try{
  const r=await post('witnesses',{action:'delete',id,rev})
  if(r.status===401)return exit()
  if(r.status===409){$('#warning').textContent='Fiche déjà supprimée ou modifiée. Fermez et actualisez le tableau.';return}
  if(r.status!==204)throw Error()
  version++
  rows=rows.filter(row=>row.id!==id)
  current=null
  dialog.close()
  draw()
  $('#feedback').textContent='Fiche supprimée.'
 }catch{$('#warning').textContent='Suppression non confirmée. Fermez et actualisez le tableau.'}
 finally{setBusy(false)}
}
function previewReply(){
 const lang=$('#replyLang').value
 $('#previewReply').hidden=!lang
 const message=lang?witnessReply(lang,current.data.prenom_contact):{subject:'',text:''}
 $('#previewReply').dir=lang==='he'?'rtl':'ltr'
 $('#replySubject').textContent=message.subject
 $('#replyBody').textContent=message.text
}
$('#replyLang').onchange=previewReply
$('#draft').onclick=()=>{
 const lang=$('#replyLang').value
 if(!lang||!current)return
 const d=current.data
 try{
  const file=witnessDraft(lang,d.prenom_contact,d.email_contact)
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([file],{type:'message/rfc822'}))
  a.download='Mizrahim-'+lang+'.eml'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 }catch{$('#warning').textContent='Vérifiez l’adresse e-mail de la personne à contacter.'}
}
function openRow(row){
 current=row
 $('#reply').open=false
 $('#replyLang').value=row.ack?.language||row.language||''
 previewReply()
 const d=row.data,box=$('#details')
 box.replaceChildren()
 function group(title,fields){
  add(box,'h3',title)
  const list=add(box,'dl')
  for(const [label,val] of Object.entries(fields)){
   const item=add(list,'div')
   add(item,'dt',label);add(item,'dd',val||'—').dir='auto'
  }
 }
 for(const key of ['temoin','contact']){
  if(key==='contact'&&d.temoin_est_contact==='oui')continue
  group(key==='contact'?'Personne à contacter':d.temoin_est_contact==='oui'?'Témoin et contact':'Témoin',{
   Nom:d['nom_'+key],Prénom:d['prenom_'+key],...(d['annee_naissance_'+key]?{'Année de naissance':d['annee_naissance_'+key]}:{Âge:d['age_'+key]}),Pays:d['pays_'+key],Résidence:key==='temoin'?d.residence_actuelle:d.residence_contact,Téléphone:d['telephone_'+key],'E-mail':d['email_'+key]})
 }
 group('Proposition',{'Reçue le':date(row.date),'Pays d’origine ou d’exil':d.pays_exil,Langues:d.langues,'Accord de contact':d.consentement_contact,'Informations complémentaires':d.informations,'Dernière modification':row.updated?date(row.updated):''})
 for(const k of ['notes','next','status'])$('#'+k).value=row[k]
 $('#warning').textContent=''
 dialog.showModal();dialog.scrollTop=0
}
function exit(){
 $('#replyLang').value=''
 previewReply()
 rows=[];current=null;dialog.close()
 for(const key of ['#details','tbody','#feedback','#count'])$(key).replaceChildren()
 $('dialog form').reset();$('#search').value='';$('#filter').value=''
 $('main').hidden=$('#logout').hidden=true
 $('#access').hidden=false;$('#password').focus()
}
$('#access').onsubmit=async e=>{
 e.preventDefault()
 const button=$('#access button'),message=$('#access [role=alert]')
 button.disabled=true;message.textContent=''
 try{
  const r=await post('witness-login',{password:$('#password').value})
  $('#password').value=''
  if(r.status===429){message.textContent='Trop de tentatives. Réessayez dans dix minutes.';return}
  if(r.status===401){message.textContent='Mot de passe incorrect.';return}
  if(r.status!==204)throw Error()
  await load()
 }catch{message.textContent='Connexion indisponible. Réessayez.'}
 finally{button.disabled=false}
}
async function load(){
 if(loading||dialog.open)return
 loading=true
 const before=version
 try{
  const r=await fetch(api+'witnesses',{cache:'no-store'})
  if(r.status===401)return exit()
  if(!r.ok)throw Error()
  const data=await r.json()
  if(!dialog.open&&before===version){$('main').hidden=$('#logout').hidden=false;$('#access').hidden=true;rows=data;draw();$('#feedback').textContent=''}
 }catch{if($('main').hidden){exit();$('#access [role=alert]').textContent='Service indisponible. Réessayez.'};$('#feedback').textContent='Actualisation indisponible. Réessayez.'}
 finally{loading=false}
}
const post=(op,data)=>fetch(api+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
$('dialog form').onsubmit=async e=>{
 e.preventDefault()
 if(busy)return
 setBusy(true)
 try{
  const fields={status:$('#status').value,notes:$('#notes').value,next:$('#next').value}
  const r=await post('witnesses',{id:current.id,rev:current.rev,...fields})
  if(r.status===401)return exit()
  if(r.status===409){$('#warning').textContent='Fiche modifiée ailleurs. Copiez vos notes, fermez et actualisez avant de réessayer.';return}
  if(!r.ok)throw Error()
  Object.assign(current,await r.json());version++;dialog.close();draw();$('#feedback').textContent='Fiche enregistrée.'
 }catch{$('#warning').textContent='Enregistrement non confirmé. Réessayez.'}
 finally{setBusy(false)}
}
$('#logout').onclick=async()=>{
 try{if(!(await post('witness-logout',{})).ok)throw Error();exit();location.reload()}
 catch{$('#feedback').textContent='Déconnexion non confirmée.'}
}
$('#close').onclick=()=>dialog.close()
$('#refresh').onclick=load
$('#search').oninput=$('#filter').onchange=draw
window.onpageshow=e=>{if(e.persisted)location.reload()}
setInterval(()=>{if(!document.hidden&&$('#access').hidden)load()},60000)
load()
