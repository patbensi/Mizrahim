const {mac,valid,write,change,json}=require('../lib/moderation')
const {timingSafeEqual}=require('node:crypto')
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 const b=req.body,sig=req.headers['x-import']
 if(req.method!=='POST'||!valid(sig)||!b||Math.abs(Date.now()-b.ts)>90000||!Number.isFinite(b.ts)||!timingSafeEqual(Buffer.from(sig),Buffer.from(mac('import:'+JSON.stringify(b)))))return res.status(403).end()
 const {id,part}=b
 if(part==='check')return res.json({count:Object.keys((await json('index')).value).length})
 if(!valid(id))return res.status(400).end()
 if(part==='entry')await change('index',rows=>{if(rows[id])return false;rows[id]=b.entry})
 else if(['original','ia'].includes(part))await write(id+'/'+part,Buffer.from(b.bytes,'base64'))
 else return res.status(400).end()
 res.status(204).end()
}
