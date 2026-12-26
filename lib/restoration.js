const {createHash,createHmac,timingSafeEqual,randomInt,randomUUID}=require('node:crypto')
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const sign=s=>createHmac('sha256',process.env.MIZRAHIM_DROPBOX).update('restoration-v1:'+s).digest('base64url')
function available(){
 return !!(monthlyLimit() && process.env.OPENAI_API_KEY && process.env.MIZRAHIM_DROPBOX && process.env.MIZRAHIM_RESTORE==='1')
}
function offer(folder,img){
 if(!available())return
 const expires=Date.now()+30*60000
 const token=Buffer.from(JSON.stringify({folder,hash:digest(img),expires})).toString('base64url')
 return {ticket:token+'.'+sign(token),expires}
}
async function auth(){
 const {client_id,refresh_token}=JSON.parse(Buffer.from(process.env.MIZRAHIM_DROPBOX,'base64'))
 const r=await fetch('https://api.dropboxapi.com/oauth2/token',{method:'POST',body:new URLSearchParams({client_id,refresh_token,grant_type:'refresh_token'}),signal:AbortSignal.timeout(12000)})
 const {access_token}=await r.json()
 if(!r.ok||!access_token)throw Error('Dropbox')
 return access_token
}
// Create-only files reserve slots across concurrent server instances.
async function put(token,path,body){
 const r=await fetch('https://content.dropboxapi.com/2/files/upload',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/octet-stream','Dropbox-API-Arg':JSON.stringify({path,mode:'add',autorename:false,strict_conflict:true})},body,signal:AbortSignal.timeout(15000)})
 const data=await r.json()
 if(r.status===409&&data.error_summary?.startsWith('path/conflict/'))return false
 if(!r.ok||data.size!==body.length)throw Error('Dropbox')
 return true
}
const dailyLimit=10
function monthlyLimit(){
 const limit=Number(process.env.MIZRAHIM_RESTORE_LIMIT||100)
 return Number.isInteger(limit)&&limit>0&&limit<=100?limit:0
}
async function slot(token,prefix,count){
 const free=Array.from({length:count},(_,i)=>i)
 while(free.length){
  const n=free.splice(randomInt(free.length),1)[0]
  if(await put(token,'/quotas-ia/'+prefix+'/'+n+'.txt',Buffer.from(randomUUID())))return true
 }
 return false
}
async function alertLimit(kind,day){
 const {RESEND_API_KEY,MIZRAHIM_NOTIFY_TO,MIZRAHIM_NOTIFY_FROM}=process.env
 const site=kind==='site'
 const daily=kind==='daily'
 const subject='MIZRAHIM — '+(daily?'Limite quotidienne de restauration atteinte pour une adresse IP':(site?'Plafond mensuel de restauration atteint':'Restauration bloquée par le quota OpenAI'))
 const text=(daily?'Une adresse IP a utilisé ses '+dailyLimit+' essais du jour. Une demande a été bloquée. Les essais reprennent à minuit UTC. Aucun crédit OpenAI n’a été consommé pour cette demande.':site?'Le site a atteint sa limite de '+monthlyLimit()+' tentatives ce mois-ci. Attends le mois suivant ou ajuste MIZRAHIM_RESTORE_LIMIT dans Vercel. Cette alerte ne concerne pas ton solde OpenAI.':'OpenAI a refusé une restauration. Vérifie le solde de ton organisation et les limites de dépenses du projet avant de recharger manuellement si nécessaire. https://platform.openai.com/settings/organization/billing/overview')+' La photo originale reste enregistrée dans Dropbox.'
 try{
  if(!RESEND_API_KEY||!MIZRAHIM_NOTIFY_FROM||!MIZRAHIM_NOTIFY_TO)throw Error()
  const r=await fetch('https://api.resend.com/emails',{
   method:'POST',signal:AbortSignal.timeout(6000),
   headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'mizrahim-ia-'+kind+'-'+day},
   body:JSON.stringify({from:MIZRAHIM_NOTIFY_FROM,to:[MIZRAHIM_NOTIFY_TO],subject,text})
  })
  if(!r.ok)console.error('Alerte IA refusée',r.status)
 }catch{console.error('Alerte IA non confirmée')}
}
async function restore(req,res){
 const fail=status=>res.status(status).json({restored:false})
 if(!available())return fail(503)
 const {ticket,photo,consent,format}=req.body
 const colorize=consent==='colorization-v1'
 if((!colorize&&consent!=='restoration-v1')||typeof ticket!=='string'||ticket.length>600||typeof photo!=='string'||photo.length>4200000||!['1536x1024','1024x1536','1024x1024'].includes(format))return fail(400)
 const [payload,sig]=ticket.split('.')
 const expected=Buffer.from(sign(payload))
 if(!sig||Buffer.byteLength(sig)!==expected.length||!timingSafeEqual(expected,Buffer.from(sig)))return fail(403)
 const {folder,hash,expires}=JSON.parse(Buffer.from(payload,'base64url'))
 const bytes=Buffer.from(photo,'base64')
 if(hash!==digest(bytes)||Date.now()>expires)return fail(403)
 const ip=req.headers['x-vercel-forwarded-for']||req.socket?.remoteAddress
 if(!ip)return fail(403)
 const token=await auth(),now=new Date().toISOString(),day=now.slice(0,10)
 if(!await put(token,folder+'accord-ia.json',Buffer.from(JSON.stringify({consent,now,format,hash}))))return fail(409)
 if(!await slot(token,day+'/'+sign(day+ip),dailyLimit)){
  await alertLimit('daily',day)
  return res.status(429).json({restored:false,limit:'daily'})
 }
 if(!await slot(token,now.slice(0,7),monthlyLimit())){
  await alertLimit('site',day)
  return res.status(429).json({restored:false,limit:'monthly'})
 }
 const data=new FormData()
 data.set('image',new Blob([bytes],{type:'image/jpeg'}),'photo.jpg')
 data.set('model','gpt-image-2')
 data.set('quality','high')
 data.set('size',format)
 data.set('output_format','jpeg')
 data.set('prompt',colorize
  ? 'Restore and colorize this family archive photograph. Reduce scratches, dust and fading. For monochrome or sepia photos, apply subtle, historically plausible natural colors with realistic skin tones. Preserve existing colors if already in color. Retain the exact identities, facial features, expressions, text, grain, lighting and composition. Do not invent objects, change clothing or crop. Fit the full photo with neutral margins if needed.'
  : 'Conservatively restore this family archive photograph. Reduce scratches, dust and fading, gently improve contrast. Preserve identities, faces, text, grain, original colors or monochrome, composition and all historical details. Do not invent details, recolor, crop or add objects. Fit the full photo with neutral margins if needed.')
 const r=await fetch('https://api.openai.com/v1/images/edits',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY},body:data,signal:AbortSignal.timeout(175000)})
 if(!r.ok){
  const error=(await r.json().catch(()=>null))?.error
  const quota=['insufficient_quota','billing_hard_limit_reached','organization_spend_limit_exceeded','project_spend_limit_exceeded','api_key_spend_limit_exceeded']
  if(quota.includes(error?.code)||quota.includes(error?.type))await alertLimit('openai',day)
  return fail(502)
 }
 const image=Buffer.from((await r.json()).data[0].b64_json,'base64')
 if(image.length<100||image.readUInt16BE()!==65496||image.readUInt16BE(image.length-2)!==65497||image.length>4400000)return fail(502)
 if(!await put(token,folder+'restauration-1.jpg',image))return fail(409)
 if(process.env.BLOB_READ_WRITE_TOKEN||process.env.BLOB_STORE_ID){
  try{await require('./moderation').restored(folder,image)}
  catch{console.error('Copie de validation IA indisponible')}
 }
 res.setHeader('Content-Type','image/jpeg')
 res.setHeader('X-Content-Type-Options','nosniff')
 return res.status(200).end(image)
}
module.exports={offer,restore,available,dailyLimit,monthlyLimit}
