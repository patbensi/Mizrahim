const photoCountry=require('../lib/photo-country')
const {randomUUID,randomBytes,timingSafeEqual}=require('node:crypto')
const {valid,hash,json,change,read,write,published}=require('../lib/moderation')
const cookie='__Host-mizrahim-admin'
const store='admin-auth-30b7177777943d1e649b00137208538e'
const derive=require('node:util').promisify(require('node:crypto').scrypt)
async function login(req,res){
 const salt='8ab8dbee1a78020701b276b32ade01b1', expected='18ddbd0e13f93ecdc4d97e36c0015d613e4112c67307c8b0e65d89692eab5908'
 const now=Date.now(),password=req.body?.password
 if(typeof password!=='string'||!password||password.length>256)return res.status(400).end()
 const client=hash(req.headers['x-real-ip']||req.socket?.remoteAddress||'unknown')
 const allowed=await change(store,a=>{
  a.tries=(a.tries||[]).filter(t=>t.time>now-600000)
  if(a.tries.length>=50||a.tries.filter(t=>t.client===client).length>=6)return false
  a.tries.push({client,time:now})
  return true
 })
 if(!allowed)return res.status(429).end()
 const digest=await derive(password.normalize('NFC'),salt,32,{N:131072,maxmem:256<<20})
 if(!timingSafeEqual(digest,Buffer.from(expected,'hex')))return res.status(401).end()
 const token=randomBytes(32).toString('hex')
 await change(store,a=>{
  a.tries=(a.tries||[]).filter(t=>t.client!==client)
  a.sessions=(a.sessions||[]).filter(s=>s.until>now).slice(-49)
  a.sessions.push({key:hash(token),until:now+28800000})
 })
 res.setHeader('Set-Cookie',cookieValue(token,28800,cookie))
 return res.status(204).end()
}
const cookieValue=(token,seconds,cookie)=>cookie+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+seconds
async function decide(b,res){
 const {id,status,restored,rev}=b
 if(!valid(id)||!['validée','écartée','en attente'].includes(status)||typeof restored!=='boolean')return res.status(400).end()
 const fields=b.country===undefined?{}:photoCountry(b.country,b.countryName)
 if(!fields)return res.status(400).end()
 for(const [k,n] of Object.entries({city:100,period:60,familyName:120,caption:2500})){
  if(typeof b[k]!=='string'||b[k].length>n)return res.status(400).end()
  fields[k]=b[k].trim()
 }
 const allowed=x=>x&&x.rev===rev&&(!restored||x.hasRestoration)&&(status!=='validée'||x.ok)
 if(!allowed((await json('index')).value[id]))return res.status(409).end()
 const next=randomUUID()
 if(status==='validée'){
  if(typeof b.jpeg!=='string'||!b.jpeg.startsWith('data:image/jpeg;base64,')||b.jpeg.length>4200000)return res.status(400).end()
  const img=Buffer.from(b.jpeg.slice(23),'base64')
  if(img.length<100||img.readUInt16BE()!==65496||img.readUInt16BE(img.length-2)!==65497)return res.status(400).end()
  await write(id+'/'+next,img)
 }
 const saved=await change('index',rows=>{
  if(!allowed(rows[id]))return false
  Object.assign(rows[id],fields,{status,restored,rev:next,publicFile:status==='validée',at:new Date().toISOString()})
  return true
 })
 return res.status(saved?200:409).json({rev:saved?next:null})
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'")
 const {op,id,v}=req.query,b=req.body||{},post=req.method==='POST'
 const fail=n=>res.status(n).end()
 if(req.method!=='GET'&&!post)return fail(405)
 if(post&&(req.headers.origin!=='https://www.mizrahim.org'||req.headers['content-type']!=='application/json'))return fail(403)
 try{
  if(!post&&op==='gallery')return res.status(200).json(published((await json('index')).value))
  if(post&&op==='login')return await login(req,res)
  if(op!=='public'){
   const token=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)
   if(!valid(token))return fail(401)
   const k=hash(token),a=(await json(store)).value
   if(!a.sessions?.some(s=>s.key===k&&s.until>Date.now()))return fail(401)
   if(!post&&op==='session')return res.status(204).end()
   if(post&&op==='logout'){
    await change(store,a=>{a.sessions=a.sessions.filter(s=>s.key!==k)})
    res.setHeader('Set-Cookie',cookieValue('',0,cookie));return fail(204)
   }
   if(!post&&op==='statistics')return await require('../lib/statistics')(req,res)
   if(op==='witnesses')return await require('../lib/witnesses').admin(req,res)
   if(post&&op==='decision')return await decide(b,res)
   if(!post&&op==='list')return res.status(200).json(Object.values((await json('index')).value).sort((a,b)=>b.date.localeCompare(a.date)))
  }
  if(post||!valid(id)||!['public','original','ia'].includes(op))return fail(404)
  const x=(await json('index')).value[id]
  if(!x||(op==='public'&&(!x.ok||x.status!=='validée'||!x.publicFile||x.rev!==v))||(op==='ia'&&!x.hasRestoration))return fail(404)
  const {data}=await read(id+'/'+(op==='public'?x.rev:op))
  if(!data)return fail(404)
  res.setHeader('Content-Type','image/jpeg')
  return res.status(200).end(data)
 }catch(e){console.error('Validation',op,e.name);return fail(503)}
}
