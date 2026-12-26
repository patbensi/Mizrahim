const crypto=require('node:crypto')
const {get,put,head}=require('@vercel/blob')
const uuid=crypto.randomUUID
const hash=s=>crypto.createHash('sha256').update(s).digest('hex')
const idFor=folder=>hash('album:'+folder)
const valid=id=>typeof id==='string'&&/^[a-f0-9]{64}$/.test(id)
function key(){
 if(!process.env.MIZRAHIM_DROPBOX)throw Error('configuration')
 return crypto.createHash('sha256').update('mizrahim-private-v1:'+process.env.MIZRAHIM_DROPBOX).digest()
}
const mac=s=>crypto.createHmac('sha256',key()).update(s).digest('hex')
async function read(path){
 const r=await get('moderation/'+path,{access:'private',useCache:false})
 if(!r)return {}
 const b=Buffer.from(await new Response(r.stream).arrayBuffer())
 const c=crypto.createDecipheriv('aes-256-gcm',key(),b.subarray(0,12))
 c.setAAD(Buffer.from(path));c.setAuthTag(b.subarray(12,28))
 if(!r.blob.etag)throw Error('etag')
 return {data:Buffer.concat([c.update(b.subarray(28)),c.final()]),etag:r.blob.etag}
}
async function write(path,data,etag){
 const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key(),iv)
 c.setAAD(Buffer.from(path))
 const bytes=Buffer.concat([c.update(data),c.final()])
 await put('moderation/'+path,Buffer.concat([iv,c.getAuthTag(),bytes]),{access:'private',addRandomSuffix:false,allowOverwrite:!!etag,ifMatch:etag,contentType:'application/octet-stream'})
}
async function json(path){
 const {data,etag}=await read(path)
 return {value:data?JSON.parse(data):{},etag}
}
async function change(path,fn){
 for(let i=0;i<4;i++){
  // Use the storage API's ETag for writes. The CDN may alter GET headers.
  let current
  try{current=await head('moderation/'+path)}catch(e){if(e.constructor.name!=='BlobNotFoundError')throw e}
  const {value,etag}=await json(path)
  if(!!current!==!!etag)continue
  const result=fn(value)
  if(result===false)return false
  try{await write(path,JSON.stringify(value),current?.etag);return result}
  catch(e){if(i===3||(!etag&&!(await json(path)).etag)||(etag&&e.constructor.name!=='BlobPreconditionFailedError'))throw e}
 }
 throw Error("Concurrent update")
}
function record(id,m){
 const v=m.publicationConsentVersion
 const current=v==='mizrahim.org/mediatheque-photos-v3'
 return {id,requestedVersion:m.requestedVersion,date:m.date,country:m.country,countryName:m.countryName||'',period:m.period||'',city:current?m.city||'':'',caption:current?m.story||'':'',familyName:m.familyName||'',status:'en attente',ok:m.publishInMediaLibrary===true&&(current||v==='mizrahim.org/mediatheque-photos-v2'),rev:uuid()}
}
async function deposit(folder,meta,img){
 const id=idFor(folder)
 await write(id+'/original',img)
 await change('index',rows=>{rows[id]=record(id,meta)})
}
async function restored(folder,img){
 const id=idFor(folder)
 await write(id+'/ia',img)
 await change('index',rows=>{if(!rows[id])return false;rows[id].hasRestoration=true})
}
function published(rows){
 const items=[],hidden=[]
 // Sort by receipt time, independent of the historical period and later edits.
 const received=x=>Date.parse(x.date)||0
 const newestFirst=Object.values(rows).sort((a,b)=>received(b)-received(a))
 for(const x of newestFirst){
  if(x.legacy)hidden.push(x.legacy)
  if(!x.ok||x.status!=='validée')continue
  const {country,countryName,period,city,caption,familyName,restored}=x
  items.push({country,countryName,period,city,caption,familyName,restored,src:x.publicFile?'/api/validation?op=public&id='+x.id+'&v='+x.rev:x.legacy})
 }
 return {items,hidden}
}
module.exports={hash,idFor,valid,mac,read,write,json,change,record,deposit,restored,published}
