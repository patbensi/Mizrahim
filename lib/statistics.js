// Called only after the back-office session check.
const dimensions = {daily:'day', pages:'requestPath', countries:'country', devices:'deviceType', sources:'referrerHostname', actions:'eventName'}
const actions = ['Soutien','Don','Temoignage','Photos','BandeAnnonce','Qualita']
const cache = new Map()
async function report(days, projectId, teamId, token) {
 const now = new Date()
 const start = new Date(now)
 start.setUTCHours(0,0,0,0)
 start.setUTCDate(start.getUTCDate()-days+1)
 async function query(by,from=start,to=now) {
  const events = by==='eventName'
  const path = events?'events/aggregate':'visits/aggregate'
  const params = new URLSearchParams({projectId,since:from.toISOString(),until:to.toISOString()})
  if(teamId)params.set('teamId',teamId)
  params.set('by',by)
  params.set('filter',"environment eq 'production'")
  if(by!=='day')params.set('limit',events?'32':'12')
  const response = await fetch('https://api.vercel.com/v1/query/web-analytics/'+path+'?'+params,{
   headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(8500),redirect:'error'
  })
  if(!response.ok)throw Error('Analytics unavailable')
  const {data} = await response.json()
  if(!Array.isArray(data))throw Error('Invalid report')
  if(by==='environment'){
   // One production group across the entire period avoids counting visitors twice.
   if(!data.length)return {visitors:0,views:0}
   const total=data.find(row=>row.environment==='production')??(data.length===1&&!data[0].environment?data[0]:null)
   if(!Number.isSafeInteger(total?.visitors)||!Number.isSafeInteger(total?.pageviews))throw Error('Invalid totals')
   return {visitors:total.visitors,views:total.pageviews}
  }
  return data.flatMap(row=>{
   const label = String(row[by==='day'?'timestamp':by]??'').slice(0,150)
   const value = events?row.count:row.pageviews
   if(!Number.isSafeInteger(value)||value<0)throw Error('Invalid row')
   if(events&&!actions.includes(label))return []
   return [[by==='day'?label.slice(0,10):label,value]]
  })
 }
 async function dailyReport(){
  const chunks=[]
  for(let offset=0;offset<days;offset+=30){
   const from=new Date(start.getTime()+offset*86400000)
   const to=new Date(Math.min(now.getTime(),from.getTime()+30*86400000-1))
   chunks.push(query('day',from,to))
  }
  return (await Promise.all(chunks)).flat()
 }
 const totals = await query('environment').catch(()=>({views:null,visitors:null}))
 const result = {...totals,start:start.toISOString(),end:now.toISOString()}
 await Promise.all(Object.entries(dimensions).map(async ([name,by])=>{
  try{result[name]=by==='day'?await dailyReport():await query(by)}catch{result[name]=null}
 }))
 // Keep the report usable if totals lag behind the daily breakdown.
 if(result.daily?.length){
  const views=result.daily.reduce((sum,[,value])=>sum+value,0)
  if(views>result.views){
   result.views=views
   if(!result.visitors)result.visitors=null
  }
 }
 if(!result.views&&result.pages?.some(([,n])=>n>0)){
  result.views=null
  result.visitors=null
 }
 if(result.views===null&&!result.pages&&!result.daily)throw Error('Missing traffic data')
 return result
}
module.exports=async function statistics(req,res){
 const days=Number(req.query.days)
 if(![7,30,90].includes(days))return res.status(400).end()
 const {VERCEL_PROJECT_ID:project,VERCEL_TEAM_ID:team,MIZRAHIM_ANALYTICS_TOKEN:token}=process.env
 if(!project||!token)return res.status(503).json({code:'setup'})
 let entry=cache.get(days)
 if(!entry||entry.until<Date.now()){
  entry={until:Date.now()+60000,promise:report(days,project,team,token)}
  cache.set(days,entry)
 }
 try{return res.status(200).json(await entry.promise)}
 catch{cache.delete(days);return res.status(502).json({code:'unavailable'})}
}
