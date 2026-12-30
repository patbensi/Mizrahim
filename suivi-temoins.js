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
function entries(row){
 const list=(row.comments||[]).map((item,index)=>({...item,index})).reverse()
 if(row.notes?.trim())list.push({text:row.notes,index:'legacy'})
 return list
}
function deleteButton(parent,row,item,label='Supprimer'){
 const button=add(parent,'button',label,'remove-comment')
 button.type='button'
 button.setAttribute('aria-label','Supprimer le commentaire « '+item.text.slice(0,60)+' »')
 button.onclick=()=>removeComment(row,item)
}
function historyTable(box,list,row){
 box.replaceChildren()
 if(!list.length){add(box,'small','Aucun commentaire pour le moment.');return}
 const table=add(box,'table',undefined,'timeline')
 const head=add(add(table,'thead'),'tr')
 for(const title of ['Date et heure','Commentaire'])add(head,'th',title).scope='col'
 const body=add(table,'tbody')
 for(const item of list){
  const line=add(body,'tr')
  const stamp=add(line,'td')
  if(item.author)add(stamp,'strong',item.author,'author')
  add(stamp,'span',item.at?date(item.at):'Date inconnue')
  deleteButton(stamp,row,item)
  add(line,'td',item.text).dir='auto'
 }
}
async function changeStatus(row,select){
 const status=select.value
 if(busy||status===row.status){select.value=row.status;return}
 const feedback=$('#feedback')
 const name=row.data.prenom_temoin+' '+row.data.nom_temoin
 setBusy(true)
 feedback.textContent='Enregistrement du statut…'
 try{
  const r=await post('witnesses',{id:row.id,rev:row.rev,status,next:row.next,comment:''})
  if(r.status===401)return exit()
  if(r.status===409){
   feedback.textContent='Cette fiche a changé. Cliquez sur Actualiser avant de modifier son statut.'
   return
  }
  if(!r.ok)throw Error()
  Object.assign(row,await r.json())
  version++
  draw()
  feedback.textContent=name+' · Statut enregistré · '+row.status
 }catch{
  feedback.textContent='Enregistrement du statut non confirmé. Cliquez sur Actualiser pour vérifier.'
 }finally{
  select.value=row.status
  setBusy(false)
  if(select.isConnected)feedback.scrollIntoView({block:'nearest'})
 }
}
const drafts=new Map()
function nextAction(cell,row){
 const field=add(cell,'textarea',undefined,'next-action')
 const message=add(cell,'small','','action-message')
 message.setAttribute('role','status')
 field.setAttribute('aria-label','Prochaine action de '+row.data.prenom_temoin+' '+row.data.nom_temoin)
 field.dir='auto'
 field.rows=2
 field.maxLength=5000
 field.placeholder='Ajouter une action…'
 field.value=drafts.get(row.id)??row.next??''
 field.readOnly=busy
 if(drafts.has(row.id))message.textContent='Modification non enregistrée'
 field.oninput=()=>{
  message.textContent=''
  if(field.value===row.next)drafts.delete(row.id)
  else drafts.set(row.id,field.value)
 }
 field.onkeydown=e=>{
  if(e.isComposing)return
  if(e.key==='Escape'){
   field.value=row.next
   drafts.delete(row.id)
   message.textContent=''
   field.blur()
  }else if(e.key==='Enter'&&!e.shiftKey){
   e.preventDefault()
   field.blur()
  }
 }
 field.onblur=async()=>{
  if(busy||field.value===row.next||!field.isConnected)return
  const {id,rev,status}=row
  const next=field.value
  drafts.set(id,next)
  setBusy(true)
  message.textContent='Enregistrement…'
  try{
   const r=await post('witnesses',{id,rev,status,next,comment:''})
   if(r.status===401)return exit()
   if(r.status===409){
    message.textContent='Fiche modifiée ailleurs. Copiez votre texte puis actualisez.'
    return
   }
   if(!r.ok)throw Error()
   Object.assign(row,await r.json())
   version++
   drafts.delete(id)
   message.textContent='Action enregistrée'
   if(!field.isConnected)draw()
  }catch{
   message.textContent='Enregistrement non confirmé. Cliquez dans la case puis réessayez.'
  }finally{setBusy(false)}
 }
}
function draw(){
 const body=$('.grid>table>tbody'),term=clean($('#search').value.trim()),filter=$('#filter').value
 const country=clean($('#countryFilter').value)
 const expanded=new Set([...body.querySelectorAll('details[open]')].map(el=>el.dataset.id))
 body.replaceChildren()
 let n=0
 for(const row of rows){
  const d=row.data
  if(filter&&row.status!==filter)continue
  if(country&&country!==(clean((d.pays_exil||'').trim())||'missing'))continue
  const list=entries(row)
  if(!clean([...Object.values(d),...list.flatMap(item=>[item.author,item.text]),row.next,row.status].join(' ')).includes(term))continue
  const tr=add(body,'tr'),td=add(tr,'td',date(row.date))
  if(!row.forwarded)add(td,'small','Envoi par e-mail à vérifier')
  if(row.ack)add(td,'small','Réponse envoyée · '+row.ack.language.toUpperCase())
  else if(row.language)add(td,'small','Réponse en attente')
  const person=add(tr,'td')
  add(person,'button',d.prenom_temoin+' '+d.nom_temoin,'link').onclick=()=>openRow(row)
  add(person,'small',(d.annee_naissance_temoin?'Naissance en '+d.annee_naissance_temoin:d.age_temoin+' ans')+' · '+d.residence_actuelle)
  add(tr,'td',d.pays_exil||'—')
  const select=add(add(tr,'td'),'select',undefined,'badge s'+states.indexOf(row.status))
  select.setAttribute('aria-label','Statut de '+d.prenom_temoin+' '+d.nom_temoin)
  for(const state of states)select.add(new Option(state,state))
  select.value=row.status
  select.disabled=busy
  select.onchange=()=>changeStatus(row,select)
  nextAction(add(tr,'td'),row)
  n++
  const cell=add(add(body,'tr',undefined,'log-row'),'td')
  cell.colSpan=5
  const bar=add(cell,'div',undefined,'line')
  const label=list.length+' commentaire'+(list.length===1?'':'s')
  add(bar,'small',list.length?'Dernier commentaire':'Aucun commentaire')
  const link=add(bar,'button','+ Ajouter un commentaire')
  link.onclick=()=>{openRow(row);$('#commentAuthor').focus()}
  if(!list.length)continue
  const details=add(cell,'details')
  details.dataset.id=row.id
  details.open=expanded.has(row.id)
  add(details,'summary',label+' · '+(list[0].author?list[0].author+' · ':'')+(list[0].at?date(list[0].at):'Date inconnue'))
  historyTable(add(details,'div'),list,row)
  const preview=add(cell,'div',undefined,'comment-preview')
  add(preview,'div',list[0].text,'latest').dir='auto'
  deleteButton(preview,row,list[0],'Supprimer ce commentaire')
 }
 $('#excelMenu').disabled=$('#printMenu').disabled=!rows.length||busy
 $('#count').textContent=n+' sur '+rows.length+' fiche'+(rows.length===1?'':'s')
 if(!n)add(add(body,'tr'),'td',rows.length?'Aucun résultat pour cette recherche.':'Aucune proposition reçue.').colSpan=5
}
let busy=false
function setBusy(value){
 busy=value
 $('#excelMenu').disabled=$('#printMenu').disabled=value||!rows.length
 $('#excelCurrent').disabled=$('#printCurrent').disabled=value
 for(const field of document.querySelectorAll(".next-action"))field.readOnly=value
 for(const button of document.querySelectorAll('.remove-comment,select.badge'))button.disabled=value
 $('#comment').disabled=value
 $('#commentAuthor').disabled=value
 syncComment()
 for(const selector of ['#remove','#close','dialog .primary'])$(selector).disabled=value
}
function syncComment(){
 const author=$('#commentAuthor')
 author.required=!!$('#comment').value.trim()
 $('#addComment').disabled=busy||!author.required||!author.value
}
function resetComment(){
 $('#comment').value=''
 $('#commentAuthor').value=''
 syncComment()
}
$('#commentAuthor').onchange=$('#comment').oninput=()=>{
 syncComment()
 $('#saved').textContent=''
}
dialog.oncancel=e=>{if(busy)e.preventDefault()}
async function removeComment(row,item){
 if(busy||!row)return
 const excerpt=item.text.slice(0,180)+(item.text.length>180?'…':'')
 if(!confirm('Supprimer définitivement ce commentaire de la fiche de '+row.data.prenom_temoin+' '+row.data.nom_temoin+' ?\n\n« '+excerpt+' »'))return
 const {id,rev}=row
 const inDialog=dialog.open,warning=inDialog?$('#warning'):$('#feedback')
 setBusy(true)
 $('#saved').textContent=warning.textContent=''
 try{
  const r=await post('witnesses',{action:'delete-comment',id,rev,index:item.index})
  if(r.status===401)return exit()
  if(r.status===409){warning.textContent='Fiche modifiée ailleurs. Actualisez le tableau avant de réessayer.';return}
  if(!r.ok)throw Error()
  Object.assign(row,await r.json())
  version++
  if(inDialog)historyTable($('#history'),entries(row),row)
  draw()
  $('#saved').textContent=$('#feedback').textContent='Commentaire supprimé.'
 }catch{warning.textContent='Suppression non confirmée. Actualisez la fiche.'}
 finally{setBusy(false);if(warning.textContent)warning.scrollIntoView({block:'nearest'})}
}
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
function renderDetails(row,box){
 box.replaceChildren()
 function group(title,fields){
  add(box,'h3',title)
  const list=add(box,'dl')
  for(const [label,val] of Object.entries(fields)){
   const item=add(list,'div')
   add(item,'dt',label);add(item,'dd',val||'—').dir='auto'
  }
 }
 witnessDetails(row,group)
}
function witnessDetails(row,group){
 const d=row.data
 for(const key of ['temoin','contact']){
  if(key==='contact'&&d.temoin_est_contact==='oui')continue
  group(key==='contact'?'Personne à contacter':d.temoin_est_contact==='oui'?'Témoin et contact':'Témoin',{
   Nom:d['nom_'+key],Prénom:d['prenom_'+key],...(d['annee_naissance_'+key]?{'Année de naissance':d['annee_naissance_'+key]}:{Âge:d['age_'+key]}),Pays:d['pays_'+key],Résidence:key==='temoin'?d.residence_actuelle:d.residence_contact,Téléphone:d['telephone_'+key],'E-mail':d['email_'+key]})
 }
 group('Proposition',{'Reçue le':date(row.date),'Pays d’origine ou d’exil':d.pays_exil,Langues:d.langues,'Accord de contact':d.consentement_contact,'Informations complémentaires':d.informations,'Dernière modification':row.updated?date(row.updated):''})
}
function openRow(row){
 if(busy)return
 current=row
 $('#reply').open=false
 $('#replyLang').value=row.ack?.language||row.language||''
 previewReply()
 const d=row.data
 renderDetails(row,$('#details'))
 $('#witnessName').textContent=d.prenom_temoin+' '+d.nom_temoin
 historyTable($('#history'),entries(row),row)
 $('#history').scrollTop=0
 resetComment()
 $('#saved').textContent=''
 for(const k of ['next','status'])$('#'+k).value=row[k]
 $('#warning').textContent=''
 dialog.showModal();dialog.scrollTop=0
}
function exit(){
 clearReport();printOptions.close();printPerson.replaceChildren()
 drafts.clear()
 $('#replyLang').value=''
 previewReply()
 rows=[];current=null;dialog.close()
 for(const key of ['#details','#witnessName','#history','.grid>table>tbody','#feedback','#count'])$(key).replaceChildren()
 $('dialog form').reset();$('#search').value='';$('#filter').value='';$('#countryFilter').value=''
 $('main').hidden=$('#logout').hidden=true
 officeLogin()
}
async function load(){
 if(loading||busy||dialog.open||printOptions.open)return
 loading=true
 const before=version
 try{
  const r=await fetch(api+'witnesses',{cache:'no-store'})
  if(r.status===401)return exit()
  if(!r.ok)throw Error()
  const data=await r.json()
  if(!busy&&!dialog.open&&!printOptions.open&&!drafts.size&&!document.activeElement?.matches('.next-action')&&before===version){$('main').hidden=$('#logout').hidden=false;$('#service').textContent='';rows=data;draw();$('#feedback').textContent=''}
 }catch{if($('main').hidden){$('#service').textContent='Service indisponible. Réessayez.'};$('#feedback').textContent='Actualisation indisponible. Réessayez.'}
 finally{loading=false}
}
const post=(op,data)=>fetch(api+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
$('dialog form').onsubmit=async e=>{
 e.preventDefault()
 if(busy)return
 syncComment()
 if(!$('#commentAuthor').reportValidity())return
 setBusy(true)
 try{
  const fields={author:$('#commentAuthor').value,status:$('#status').value,comment:$('#comment').value.trim(),next:$('#next').value}
  const r=await post('witnesses',{id:current.id,rev:current.rev,...fields})
  if(r.status===401)return exit()
  if(r.status===409){$('#warning').textContent='Fiche modifiée ailleurs. Copiez vos notes, fermez et actualisez avant de réessayer.';return}
  if(!r.ok)throw Error()
  Object.assign(current,await r.json())
  version++
  draw()
  $('#warning').textContent=''
  resetComment()
  if(e.submitter===$('#addComment')){
   historyTable($('#history'),entries(current),current)
   $('#history').scrollTop=0
   $('#saved').textContent='Commentaire ajouté.'
  }else dialog.close()
  $('#feedback').textContent='Fiche enregistrée.'
 }catch{$('#warning').textContent='Enregistrement non confirmé. Réessayez.'}
 finally{setBusy(false);if($('#warning').textContent)$('#warning').scrollIntoView({block:'nearest'})}
}
$('#close').onclick=()=>dialog.close()
$('#refresh').onclick=()=>{
 if(busy||loading)return
 if(drafts.size&&!confirm('Abandonner les modifications non enregistrées des prochaines actions et actualiser ?'))return
 drafts.clear()
 load()
}
$('#search').oninput=$('#filter').onchange=$('#countryFilter').onchange=draw
window.onpageshow=e=>{if(e.persisted)location.reload()}
setInterval(()=>{if(!document.hidden&&!$('main').hidden&&!drafts.size&&!document.activeElement?.matches('select.badge,.next-action'))load()},60000)
const printOptions=$('#printOptions'),printPerson=$('#printPerson')
const fullName=d=>[d.prenom_temoin,d.nom_temoin].filter(Boolean).join(' ')||'Nom non renseigné'
let excelMode=false,exporting=false
$('#printMenu').onclick=()=>openOutput(false)
$('#excelMenu').onclick=()=>openOutput(true)
function openOutput(excel){
 if(busy||!rows.length)return
 excelMode=excel
 const action=excel?'Exporter':'Imprimer'
 $('#printTitle').textContent=excel?'Export Excel':'Impression'
 $('#printOptions .muted').textContent=(excel?'Fichier Excel (.xlsx) contenant uniquement les données enregistrées.':'Seules les informations enregistrées seront imprimées.')+' Les filtres du tableau ne s’appliquent pas.'
 $('#printOne').textContent=action+' cette fiche'
 $('#printList').textContent=action+' la liste complète'
 $('#printAll').textContent=action+' toutes les fiches avec les commentaires'
 $('#exportMessage').textContent=''
 printPerson.replaceChildren(new Option('Choisir un témoin…',''))
 const sorted=[...rows].sort((a,b)=>fullName(a.data).localeCompare(fullName(b.data),'fr'))
 for(const row of sorted){
  printPerson.add(new Option([fullName(row.data),row.data.pays_exil,date(row.date)].filter(Boolean).join(' · '),row.id))
 }
 $('#printOne').disabled=true
 printOptions.showModal()
}
printPerson.onchange=()=>{$('#printOne').disabled=!printPerson.value}
$('#closePrint').onclick=()=>printOptions.close()
const output=(data,summary=false)=>excelMode?exportExcel(data,summary):printWitnesses(data,summary)
$('#printOne').onclick=()=>output(rows.filter(row=>row.id===printPerson.value))
$('#excelCurrent').onclick=()=>exportExcel([current])
$('#printCurrent').onclick=()=>printWitnesses([current])
$('#printAll').onclick=()=>output(rows)
$('#printList').onclick=()=>output(rows,true)

function clearReport(){
 document.body.classList.remove('printing')
 $('#printReport')?.remove()
}
window.addEventListener('afterprint',clearReport)
function confirmSaved(action){
 const changed=dialog.open&&($('#comment').value.trim()||$('#next').value!==(current.next||'')||$('#status').value!==current.status)
 return (!changed&&!drafts.size)||confirm('Des modifications ne sont pas enregistrées. '+action+' uniquement les données enregistrées ?')
}

async function exportExcel(selected,summary=false){
 if(!selected.length||busy||exporting||!confirmSaved('Exporter'))return
 const message=dialog.open?$('#warning'):$('#exportMessage')
 exporting=true
 message.textContent='Préparation du fichier Excel…'
 try{
  const {downloadWorkbook}=await import('./export-temoins.js?v=1')
  await downloadWorkbook(selected,summary,{fullName,witnessDetails,entries})
  message.textContent='Téléchargement lancé.'
 }catch{
  message.textContent='Export impossible. Réessayez après avoir actualisé la page.'
 }finally{exporting=false}
}

function printWitnesses(selected,summary=false){
 if(!selected.length||busy||!confirmSaved('Imprimer'))return
 clearReport()
 const report=add(document.body,'div')
 report.id='printReport'
 function page(title){
  const article=add(report,'article'),head=add(article,'div',undefined,'mast')
  add(head,'b','MIZRAHIM')
  add(head,'span','Appel à témoins · Confidentiel · '+new Date().toLocaleDateString('fr-FR'))
  add(article,'h2',title).dir='auto'
  return article
 }
 if(summary){
  const article=page('Liste des témoins ('+selected.length+')')
  const table=add(article,'table'),head=add(add(table,'thead'),'tr'),body=add(table,'tbody')
  for(const title of ['Témoin','Origine / exil','Contact','Statut','Prochaine action'])add(head,'th',title)
  for(const {data:d,status,next} of selected){
   const tr=add(body,'tr'),contact=d.temoin_est_contact==='oui'?null:[d.prenom_contact,d.nom_contact].filter(Boolean).join(' ')
   const info=[contact,d.telephone_contact||d.telephone_temoin,d.email_contact||d.email_temoin].filter(Boolean).join('\n')
   for(const value of [fullName(d),d.pays_exil,info,status,next])add(tr,'td',value||'—').dir='auto'
  }
 }else for(const row of selected){
  const article=page(fullName(row.data))
  add(article,'strong',row.status)
  add(article,'p','Prochaine action · '+(row.next||'Non renseignée'))
  renderDetails(row,add(article,'div'))
  const comments=entries(row).reverse()
  add(article,'h3','Historique des commentaires ('+comments.length+')')
  if(!comments.length)add(article,'p','Aucun commentaire')
  for(const item of comments){
   const note=add(article,'div',undefined,'note')
   add(note,'strong',[item.at?date(item.at):'Date inconnue',item.author].filter(Boolean).join(' · '))
   add(note,'p',item.text).dir='auto'
  }
 }
 document.body.classList.add('printing')
 window.print()
}
load()
