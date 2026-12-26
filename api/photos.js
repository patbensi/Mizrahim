const {offer,restore,available,dailyLimit,monthlyLimit}=require('../lib/restoration.js')
const {randomUUID}=require('node:crypto')
const limits=new Map()
async function notifyModerator(folder,country,countryName,review){
 const {RESEND_API_KEY,MIZRAHIM_NOTIFY_TO,MIZRAHIM_NOTIFY_FROM}=process.env
 if(!RESEND_API_KEY||!MIZRAHIM_NOTIFY_TO||!MIZRAHIM_NOTIFY_FROM){
  console.warn('Notification photo non configurée')
  return
 }
 try{
  const place=countryName||new Intl.DisplayNames(['fr'],{type:'region'}).of(country)
  const response=await fetch('https://api.resend.com/emails',{
   method:'POST',signal:AbortSignal.timeout(6000),
   headers:{Authorization:'Bearer '+RESEND_API_KEY,'Content-Type':'application/json','Idempotency-Key':'photo-'+folder.split('/')[1]},
   body:JSON.stringify({from:MIZRAHIM_NOTIFY_FROM,to:[MIZRAHIM_NOTIFY_TO],
    subject:'MIZRAHIM — Nouvelle photo à valider · '+place,
    text:review?'Une photo vient d’être déposée ('+place+').\n\nOuvrir la fiche de validation sur ton téléphone ou ton ordinateur :\nhttps://www.mizrahim.org/validation.html#'+review:'Une photo vient d’être déposée dans Dropbox ('+place+').\n\nSur ton Mac, ouvre le module de validation après synchronisation de Dropbox.\nhttp://127.0.0.1:8758/\n\nLe serveur local doit être actif.'})
  })
  if(!response.ok)console.error('Notification photo refusée',response.status)
 }catch{console.error('Notification photo non confirmée')}
}
module.exports=async function(req,res){
 res.setHeader('Cache-Control','no-store')
 if(req.method==='GET')return res.status(200).json({restoration:available(),dailyLimit,monthlyLimit:monthlyLimit()})
 const fail=n=>res.status(n).json({saved:false})
 if(req.method!=='POST'||!['https://www.mizrahim.org','https://mizrahim.org'].includes(req.headers.origin)||req.headers['content-type']!=='application/json')return fail(403)
 try{
 const f=req.body
 if(f?.action==='restore')return await restore(req,res)
 if(f?.publishInMediaLibrary!=='yes'||!['TN','SY','MA','LB','LY','IQ','DZ','YE','EG','IL','ZZ'].includes(f.country))return fail(400)
 if(f.requestedVersion!==undefined&&!['original','restore','colorize'].includes(f.requestedVersion))return fail(400)
 const meta={requestedVersion:f.requestedVersion,date:new Date().toISOString(),publishInMediaLibrary:true,publicationConsentVersion:f.captionConsent==='public-v3'?'mizrahim.org/mediatheque-photos-v3':'mizrahim.org/mediatheque-photos-v2'}
 for(const [key,max] of Object.entries({country:2,fullname:120,email:254,city:100,period:60,story:300})){
 if(typeof f[key]!=='string'||f[key].length>max)return fail(400)
 meta[key]=f[key].trim()
 }
 if(meta.country==='ZZ'){
 const name=f.countryName
 if(typeof name!=='string'||name.length>80||!/^(?=.*\p{L})[\p{L}\p{M} .’'(),ʻʼ‐‑–-]+$/u.test(name.trim()))return fail(400)
 meta.countryName=name.trim().replace(/\s+/g,' ')
 }
 const familyName=f.familyName??''
 if(typeof familyName!=='string'||familyName.length>120)return fail(400)
 if(familyName.trim())meta.familyName=familyName.trim()
 if(!meta.fullname||!/^\S+@\S+\.\S+$/.test(meta.email)||typeof f.photo!=='string'||f.photo.length>4200000)return fail(400)
 const img=Buffer.from(f.photo,'base64')
 if(img.length<100||img.readUInt16BE()!==65496||img.readUInt16BE(img.length-2)!==65497)return fail(400)
 if(!process.env.MIZRAHIM_DROPBOX)return fail(503)
 const ip=req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||'unknown'
 for(const [k,v] of limits)if(v.until<Date.now())limits.delete(k)
 const rate=limits.get(ip)||{until:Date.now()+600000,count:0}
 limits.set(ip,rate)
 if(++rate.count>25)return fail(429)
 const {client_id,refresh_token}=JSON.parse(Buffer.from(process.env.MIZRAHIM_DROPBOX,'base64').toString())
 const auth=await fetch('https://api.dropboxapi.com/oauth2/token',{method:'POST',body:new URLSearchParams({client_id,refresh_token,grant_type:'refresh_token'})})
 const {access_token}=await auth.json()
 if(!auth.ok||!access_token)return fail(502)
 const folder='/'+meta.date.slice(0,10)+'-'+meta.country+'-'+randomUUID()+'/'
 for(const [name,body] of [['1.jpeg',img],['recit.json',Buffer.from(JSON.stringify(meta,null,2))]]){
 const r=await fetch('https://content.dropboxapi.com/2/files/upload',{method:'POST',headers:{Authorization:'Bearer '+access_token,'Content-Type':'application/octet-stream','Dropbox-API-Arg':JSON.stringify({path:folder+name,mode:'add',autorename:false,strict_conflict:true})},body})
 if(!r.ok||(await r.json()).size!==body.length)return fail(502)
 }
 let review
 if(process.env.BLOB_READ_WRITE_TOKEN||process.env.BLOB_STORE_ID){
  try{
   const {deposit,idFor}=require('../lib/moderation')
   await deposit(folder,meta,img)
   review=idFor(folder)
  }catch{console.error('Validation distante indisponible')}
 }
 await notifyModerator(folder,meta.country,meta.countryName,review)
 return res.status(201).json({saved:true,restoration:offer(folder,img)})
 }catch{return fail(502)}
}
