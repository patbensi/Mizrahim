(()=>{
 document.querySelector("#logout").hidden=false
 const period=document.querySelector('#days'), reports=document.querySelector('#reports'), status=document.querySelector('#service')
 const number=n=>n.toLocaleString('fr-FR')
 const date=d=>new Date(d).toLocaleDateString('fr-FR',{day:'numeric',month:'short',timeZone:'UTC'})
 const regions=new Intl.DisplayNames(['fr'],{type:'region'})
 const labels={pages:'Pages consultées',countries:'Pays',sources:'Provenance',devices:'Appareils',actions:'Clics sur les boutons'}
 const names={Soutien:'Soutenez le projet',Don:'Faire un don',Temoignage:'Appel à témoins',Photos:'Ajout de photos',BandeAnnonce:'Bande-annonce',Qualita:'Entretien Qualita',
 desktop:'Ordinateur',mobile:'Mobile',tablet:'Tablette',Others:'Autres',Other:'Autres',
 '/':'Accueil','/index.html':'Accueil','/actualites.html':'Actualités','/temoins.html':'Appel à témoins','/photos.html':'Ajout de photos','/phototheque.html':'Photothèque','/auteurs.html':'Qui sommes-nous','/mediatheque.html':'Un peu d’histoire','/soutenir.html':'Soutien','/mentions-legales.html':'Mentions légales'}
 function add(parent,tag,text='',cls=''){
  const el=document.createElement(tag)
  el.textContent=text;el.className=cls;parent.append(el);return el
 }
 function show(data){
  status.textContent='Du '+date(data.start)+' au '+date(data.end)+' · UTC · Journée en cours incluse'
  if(data.visitors==null||data.views==null)status.textContent+=' · Certains totaux sont temporairement indisponibles.'
  if(data.views===0)status.textContent+=' · Aucune vue enregistrée sur la période.'
  for(const [key,title] of [['visitors','Visiteurs'],['views','Pages vues']]){
   add(add(reports,'article',title,'metric'),'strong',data[key]==null?'—':number(data[key]))
  }
  const timeline=add(reports,'article','','wide')
  add(timeline,'h2','Pages vues par jour')
  if(data.daily){
   const values=new Map(data.daily),max=Math.max(1,...values.values())
   const chart=add(timeline,'div','','chart'),detail=add(timeline,'details')
   chart.setAttribute('aria-hidden','true')
   add(detail,'summary','Voir les chiffres par jour')
   for(let day=Date.parse(data.start);day<=Date.parse(data.end);day+=86400000){
    const n=values.get(new Date(day).toISOString().slice(0,10))||0
    const bar=add(chart,'i')
    bar.style.height=n*100/max+'%'
    bar.title=date(day)+' · '+number(n)
    const row=add(detail,'div',date(day),'row')
    add(row,'b',number(n))
   }
   const axis=add(timeline,'div',date(data.start),'row')
   add(axis,'span',date(data.end));timeline.append(detail)
  }else add(timeline,'p','Courbe indisponible.')
  for(const [key,title] of Object.entries(labels)){
   const card=add(reports,'article','',key==='actions'?'wide':'')
   add(card,'h2',title)
   add(card,'small',key==='actions'?'Un clic sur « Faire un don » ne confirme pas un paiement.':'En pages vues')
   if(!data[key]?.length){add(card,'p',data[key]?'Aucune donnée sur la période.':'Données indisponibles.');continue}
   const groups=new Map()
   for(const [raw,count] of data[key]){
    let label=Object.hasOwn(names,raw)?names[raw]:raw
    if(key==='countries'&&/^[A-Z]{2}$/.test(raw))label=regions.of(raw)
    label||=key==='sources'?'Accès direct ou inconnu':'Inconnu'
    groups.set(label,(groups.get(label)||0)+count)
   }
   const max=Math.max(1,...groups.values())
   for(const [label,count] of [...groups].sort((a,b)=>b[1]-a[1])){
    const item=add(card,'div','','item')
    add(add(item,'div',label,'row'),'b',number(count))
    add(add(item,'div','','track'),'div','','bar').style.width=count*100/max+'%'
   }
  }
  reports.hidden=false
 }
 async function load(){
  reports.hidden=true;reports.replaceChildren();period.disabled=true
  status.textContent='Chargement des statistiques…'
  try{
   const r=await fetch('/api/validation?op=statistics&days='+period.value,{cache:'no-store'})
   if(r.status===401)return officeLogin()
   if(r.status===503){status.textContent='La connexion à Vercel Web Analytics reste à configurer.';return}
   if(!r.ok)throw Error()
   show(await r.json())
  }catch{status.textContent='Statistiques indisponibles. Actualisez la page pour réessayer.'}
  finally{period.disabled=false}
 }
 period.onchange=load
 load()
})()
