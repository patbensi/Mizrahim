const {submit}=require('../lib/witnesses')
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store')
 if(req.method!=='POST'||!['https://www.mizrahim.org','https://mizrahim.org'].includes(req.headers.origin)||!/^application\/(json|x-www-form-urlencoded)(;|$)/i.test(req.headers['content-type']||''))return res.status(403).end()
 try{return await submit(req,res)}catch{return res.status(503).end()}
}
