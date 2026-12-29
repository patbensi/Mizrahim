const {randomUUID}=require('node:crypto')
const {json,change,hash}=require('./moderation')
const path='witnesses'
const states=['À contacter','Contacté','Entretien prévu','Entretien réalisé','En attente','Classé']
const limits=new Map()
function parse(body){
 const data={}
 function field(name,value=body[name],optional=false){
  if(typeof value!=='string'||value.length>(name==='informations'?10000:300)||(!optional&&!value.trim()))throw Error()
  data[name]=value.trim()
 }
 field('consentement_contact')
 field('temoin_est_contact',body.temoin_est_contact??'non')
 if(data.consentement_contact!=='oui'||!['oui','non'].includes(data.temoin_est_contact))throw Error()
 for(const who of ['contact','temoin']){
  for(const key of ['nom','prenom','email','telephone','pays','residence','annee_naissance']){
   const name=key==='residence'&&who==='temoin'?'residence_actuelle':key+'_'+who
   field(name,who==='temoin'&&data.temoin_est_contact==='oui'?data[key+'_contact']:body[name])
  }
  const year=data['annee_naissance_'+who],current=new Date().getFullYear()
  if(!/^\d{4}$/.test(year)||Number(year)<current-120||Number(year)>current||!/^\S+@[^@\s]+$/.test(data['email_'+who]))throw Error()
 }
 for(const key of ['pays_exil','langues','informations'])field(key,body[key]??'',true)
 return data
}
async function notifyWitness(id,data){
 const {RESEND_API_KEY,MIZRAHIM_NOTIFY_FROM}=process.env
 if(!RESEND_API_KEY||!MIZRAHIM_NOTIFY_FROM)throw Error('Configuration mail absente')
 function person(who){
  const residence=who==='temoin'?data.residence_actuelle:data.residence_contact
  return [
   data['prenom_'+who]+' '+data['nom_'+who],
   'E-mail : '+data['email_'+who],
   'Téléphone : '+data['telephone_'+who],
   'Pays : '+data['pays_'+who],
   'Résidence : '+residence,
   'Année de naissance : '+data['annee_naissance_'+who]
  ].join('\n')
 }
 const text=[
  'Nouvelle réponse à l’appel à témoins de MIZRAHIM',
  data.temoin_est_contact==='oui'?'Témoin et contact':'Personne à contacter',
  person('contact'),
  ...(data.temoin_est_contact==='oui'?[]:['Témoin proposé',person('temoin')]),
  'Pays d’origine ou d’exil : '+(data.pays_exil||'Non renseigné'),
  'Langues : '+(data.langues||'Non renseignées'),
  'Informations complémentaires : '+(data.informations||'Aucune'),
  'Accord pour être contacté : '+data.consentement_contact,
  'Tableau de suivi : https://www.mizrahim.org/suivi-temoins.html'
 ].join('\n\n')
 const response=await fetch('https://api.resend.com/emails',{
  method:'POST',signal:AbortSignal.timeout(7000),
  headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'temoin-'+id},
  body:JSON.stringify({from:MIZRAHIM_NOTIFY_FROM,to:['contact@mizrahim.org'],
   subject:'MIZRAHIM — Nouvelle réponse à l’appel à témoins',text})
 })
 if(!response.ok)throw Error('Envoi refusé')
}
const {witnessReply}=require('../reponse-temoins')
async function acknowledge(row,language){
 const {email_contact:email,prenom_contact:name,consentement_contact:consent}=row.data
 const from='contact@mizrahim.org'
 if(consent!=='oui'||!process.env.RESEND_API_KEY||!['fr','en','he'].includes(language)||
    !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(email)||email.toLowerCase()===from)throw Error('configuration')
 const message=witnessReply(language,name)
 const result=await fetch('https://api.resend.com/emails',{
  method:'POST',signal:AbortSignal.timeout(7000),
  headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'ack-'+row.id},
  body:JSON.stringify({from:'MIZRAHIM <'+from+'>',reply_to:from,to:[email],...message})
 })
 const info=await result.json()
 if(!result.ok||!info.id)throw Error('resend-'+result.status)
 const receipt={at:new Date().toISOString(),language,messageId:info.id}
 await change(path,rows=>{
  if(!rows[row.id]||rows[row.id].ack)return false
  rows[row.id].ack=receipt
  return true
 })
}
async function submit(req,res){
 const now=Date.now(),ip=req.headers['x-real-ip']||req.socket?.remoteAddress
 for(const [k,v] of limits)if(v.until<now)limits.delete(k)
 const bucket=limits.get(ip)||{until:now+60000,count:0}
 limits.set(ip,bucket)
 if(++bucket.count>10)return res.status(429).end()
 let data
 try{data=parse(req.body)}catch{return res.status(400).end()}
 const id=hash(JSON.stringify(data)+Math.floor(now/86400000))
 const row=await change(path,rows=>{
  if(rows[id])return rows[id].forwarded&&rows[id].ack?false:rows[id]
  const language=['fr','en','he'].includes(req.body.langue_formulaire)?req.body.langue_formulaire:'fr'
  rows[id]={id,language,date:new Date(now).toISOString(),data,status:states[0],notes:'',next:'',rev:randomUUID(),forwarded:false}
  return rows[id]
 })
 if(row&&!row.forwarded){
  try{
   await notifyWitness(id,data)
   await change(path,rows=>{
    if(!rows[id])return false
    rows[id].forwarded=true
    return true
   })
  }catch{console.warn('Notification témoin non confirmée')}
 }
 if(row&&row.language&&!row.ack){
  try{await acknowledge(row,row.language)}
  catch{console.warn('Accusé de réception non confirmé')}
 }
 if(req.headers['content-type'].startsWith('application/x-www-form-urlencoded'))return res.redirect(303,'/temoins.html?envoye=1#confirmation')
 return res.status(204).end()
}
async function admin(req,res){
 if(req.method==='GET')return res.status(200).json(Object.values((await json(path)).value).sort((a,b)=>b.date.localeCompare(a.date)))
 const {id,rev,status,notes,next,action}=req.body||{}
 if(action==='acknowledge'){
  if(typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id)||!rev)return res.status(400).end()
  const row=(await json(path)).value[id]
  if(!row||row.rev!==rev||row.ack)return res.status(409).end()
  try{await acknowledge(row,row.language||req.body.language)}
  catch(e){return res.status(502).json({error:/^resend-[0-9]{3}$/.test(e.message)?e.message:'unconfirmed'})}
  return res.status(204).end()
 }
 if(action==='delete'){
  if(typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id)||typeof rev!=='string'||!rev)return res.status(400).end()
  const removed=await change(path,rows=>{
   if(!rows[id]||rows[id].rev!==rev)return false
   delete rows[id]
   return true
  })
  return res.status(removed?204:409).end()
 }
 if(typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id)||!states.includes(status)||![notes,next].every(v=>typeof v==='string'&&v.length<=5000))return res.status(400).end()
 const updated=await change(path,rows=>{
  const row=rows[id]
  if(!row||row.rev!==rev)return false
  return Object.assign(row,{status,notes,next,rev:randomUUID(),updated:new Date().toISOString()})
 })
 return updated?res.status(200).json(updated):res.status(409).end()
}
module.exports={submit,admin}
