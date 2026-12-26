const {mac,valid,read,hash,write,change,json}=require('../lib/moderation')
const {timingSafeEqual}=require('node:crypto')
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 const b=req.body,sig=req.headers['x-import']
 if(req.method!=='POST'||!valid(sig)||!b||Math.abs(Date.now()-b.ts)>90000||!Number.isFinite(b.ts)||!timingSafeEqual(Buffer.from(sig),Buffer.from(mac('import:'+JSON.stringify(b)))))return res.status(403).end()
 try{
 const {id,part}=b
 if(part==='check')return res.json({count:Object.keys((await json('index')).value).length})
 if(!valid(id))return res.status(400).end()
 if(part==='entry'){
  await change('index',rows=>{if(rows[id])return false;rows[id]=b.entry})
  const entry=(await json('index')).value[id]
  if(entry?.status!==b.entry.status)return res.status(409).end()
 }
 else if(['original','ia'].includes(part)){
  const path=id+'/'+part,data=Buffer.from(b.bytes,'base64')
  if(!(await read(path)).data)await write(path,data)
  if(hash((await read(path)).data)!==hash(data))return res.status(409).end()
 }
 else return res.status(400).end()
 res.status(204).end()
 }catch(e){res.status(503).json({kind:e.constructor.name,reason:String(e.message).replace(/[a-zA-Z0-9_-]{18,}/g,'...').slice(0,170)})}
}
