const {randomUUID,randomInt,randomBytes,timingSafeEqual}=require('node:crypto')
const {valid,mac,hash,json,change,read,write,published}=require('../lib/moderation')
const photoCookie='__Host-mizrahim'
const witnessCookie='__Host-mizrahim-witness'
const witnessAuth='witness-auth-cb9d19eeb0c50c80b719f0fc5a3c25e5'
const derive=require('node:util').promisify(require('node:crypto').scrypt)
async function witnessLogin(req,res){
 const now=Date.now(),password=req.body?.password
 if(typeof password!=='string'||!password||password.length>256)return res.status(400).end()
 const client=hash(req.headers['x-real-ip']||req.socket?.remoteAddress||'unknown')
 const allowed=await change(witnessAuth,a=>{
  a.tries=(a.tries||[]).filter(t=>t.time>now-600000)
  if(a.tries.length>=50||a.tries.filter(t=>t.client===client).length>=6)return false
  a.tries.push({client,time:now})
  return true
 })
 if(!allowed)return res.status(429).end()
 const digest=await derive(password.normalize('NFC'),'cb9d19eeb0c50c80b719f0fc5a3c25e5',32,{N:131072,maxmem:256<<20})
 if(!timingSafeEqual(digest,Buffer.from('f823c97636b7133887bceb8f4bf5b76d173f8ede7c25f3dd0c47479d076c2c39','hex')))return res.status(401).end()
 const token=randomBytes(32).toString('hex')
 await change(witnessAuth,a=>{
  a.tries=(a.tries||[]).filter(t=>t.client!==client)
  a.sessions=(a.sessions||[]).filter(s=>s.until>now).slice(-49)
  a.sessions.push({key:hash(token),until:now+28800000})
 })
 res.setHeader('Set-Cookie',cookieValue(token,28800,witnessCookie))
 return res.status(204).end()
}
const cookieValue=(token,seconds,cookie=photoCookie)=>cookie+'='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+seconds
const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
async function login(op,b,res){
 const to=process.env.MIZRAHIM_NOTIFY_TO,now=Date.now()
 if(!to||!process.env.RESEND_API_KEY||!process.env.MIZRAHIM_NOTIFY_FROM)return res.status(503).end()
 if(op==='request'){
  if(typeof b.email!=='string'||!equal(b.email.trim().toLowerCase(),to.toLowerCase()))return res.status(202).end()
  const code=String(randomInt(100000000)).padStart(8,'0'),nonce=randomUUID()
  const ok=await change('auth',a=>{
   if(a.sent>now-90000)return false
   a.sent=now;a.nonce=nonce;a.challenge=mac(nonce+code);a.attempts=0
   return true
  })
  if(ok){
   const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.MIZRAHIM_NOTIFY_FROM,to:[to],subject:'MIZRAHIM · Connexion à la validation',text:'Ton code de connexion est '+code+'. Il expire dans 10 minutes. Saisis-le uniquement sur www.mizrahim.org/validation.html. Si tu n’as pas demandé ce code, ignore ce message.'}),signal:AbortSignal.timeout(9000)})
   if(!r.ok)return res.status(503).end()
  }
  return res.status(202).end()
 }
 if(typeof b.code!=='string'||!/^\d{8}$/.test(b.code))return res.status(401).end()
 const token=randomBytes(32).toString('hex')
 const ok=await change('auth',a=>{
  if(!a.challenge||a.sent<now-600000||a.attempts>=5)return false
  a.attempts++
  if(!equal(a.challenge,mac(a.nonce+b.code)))return null
  delete a.challenge
  a.sessions=(a.sessions||[]).filter(s=>s.until>now).slice(-4)
  a.sessions.push({key:hash(token),until:now+28800000})
  return true
 })
 if(!ok)return res.status(401).end()
 res.setHeader('Set-Cookie',cookieValue(token,28800))
 return res.status(204).end()
}
async function decide(b,res){
 const {id,status,restored,rev}=b
 if(!valid(id)||!['validée','écartée','en attente'].includes(status)||typeof restored!=='boolean')return res.status(400).end()
 const fields={}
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
  if(post&&['request','login'].includes(op))return await login(op,b,res)
  if(post&&op==='witness-login')return await witnessLogin(req,res)
  if(op!=='public'){
   const witness=op==='witnesses'||op==='witness-logout'
   const cookie=witness?witnessCookie:photoCookie,store=witness?witnessAuth:'auth'
   const token=(req.headers.cookie||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(cookie+'='))?.slice(cookie.length+1)
   if(!valid(token))return fail(401)
   const k=hash(token),a=(await json(store)).value
   if(!a.sessions?.some(s=>s.key===k&&s.until>Date.now()))return fail(401)
   if(post&&(op==='logout'||op==='witness-logout')){
    await change(store,a=>{a.sessions=a.sessions.filter(s=>s.key!==k)})
    res.setHeader('Set-Cookie',cookieValue('',0,cookie));return fail(204)
   }
   if(op==='witnesses')return await require('../lib/witnesses').admin(req,res)
   if(witness)return fail(405)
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
