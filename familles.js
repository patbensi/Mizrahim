// Only the moderator's current public list can authorize a family photo.
function watchFamilyPhotos(render){
 let previous,revision=0
 async function refresh(){
  if(document.hidden)return
  const request=++revision
  let rows=[]
  try{
   const response=await fetch('/api/validation?op=gallery',{cache:'no-store',signal:AbortSignal.timeout(12000)})
   if(response.ok){
    const {items}=await response.json()
    if(Array.isArray(items))rows=items
   }
  }catch{}
  const key=JSON.stringify(rows)
  if(request!==revision||key===previous)return
  render(rows)
  previous=key
 }
 window.addEventListener('storage',e=>{if(e.key==='mizrahim-gallery-change')refresh()})
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()})
 document.addEventListener('visibilitychange',refresh)
 setInterval(refresh,45000)
 refresh()
}
function familyPhotos(filter,rows){
 const normalize=s=>s.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase().replace(/\s+/g,' ')
 const labels=new Map()
 for(const o of filter.options)if(o.value)for(const label of Object.values(o.dataset))labels.set(normalize(label),o.value)
 const additions=document.createDocumentFragment()
 for(const x of rows){
 if(!/^famille-[a-f0-9]{64}\.jpg$/.test(x.src)&&!/^\/api\/validation\?op=public&id=[a-f0-9]{64}&v=[a-f0-9-]{36}$/.test(x.src))continue
 const figure=document.createElement('figure'),button=document.createElement('button'),img=new Image(),caption=document.createElement('figcaption')
 let code=x.country||'',custom=''
 if(code==='ZZ'){
 const label=(x.countryName||'').trim()
 if(!label)continue
 const key=normalize(label)
 code=labels.get(key)||'custom:'+key
 if(code.startsWith('custom:')){
 let opt=Array.from(filter.options).find(o=>o.value===code)
 if(!opt){opt=new Option(label,code);filter.add(opt)}
 custom=opt.text
 }
 }
 figure.dataset.country=code
 img.loading="lazy";img.src=x.src;img.alt=x.caption||'Mizrahim';const title=document.createElement('strong'),text=document.createElement('span')
 text.textContent=x.caption; text.style.whiteSpace="pre-line"; text.dir="auto"
 if(/^[A-Z]{2}$/.test(x.country)){
 const period=(x.period||'').trim().replace(/^(Janvier|Février|Mars|Avril|Mai|Juin|Juillet|Août|Septembre|Octobre|Novembre|Décembre)\b/,m=>m.toLowerCase())
 for(const lang of ['fr','en','he']){
 const country=custom||new Intl.DisplayNames([lang],{type:'region'}).of(code)
 const date=period||{fr:'date inconnue',en:'date unknown',he:'תאריך לא ידוע'}[lang]
 title.dataset[lang]=[country,x.city,date].filter(Boolean).join(' · ')
 }
 title.textContent=title.dataset[document.documentElement.lang]||title.dataset.fr
 caption.append(title)
 }
 caption.append(text)
 const surname=(x.familyName||'').trim().replace(/^(?:(?:famille|family|משפחת)\s+)+/iu,'').replace(/\s+family$/iu,'').trim()
 if(surname){
 const family=document.createElement('strong')
 family.dir='auto';family.style.cssText='display:block;margin-top:5px;color:#8d1b36'
 family.dataset.fr='Famille '+surname
 family.dataset.en=surname+' family'
 family.dataset.he='משפחת '+surname
 family.textContent=family.dataset[document.documentElement.lang]||family.dataset.fr
 caption.append(family)
 }
 if(x.restored){
 const badge=document.createElement('small')
 Object.assign(badge.dataset,{fr:'Photo restaurée par IA',en:'AI-restored photo',he:'תמונה ששוחזרה בבינה מלאכותית'})
 badge.textContent=badge.dataset[document.documentElement.lang]||badge.dataset.fr
 caption.append(badge)
 }
 button.append(img);figure.append(button,caption);additions.append(figure)
 }
 return additions
}

if(document.querySelector("#familles"))(async()=>{
 const box=document.querySelector('#familles'),grid=box.querySelector('#routes'),dialog=box.querySelector('dialog')
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 grid.onclick=e=>{
 const button=e.target.closest('button')
 if(!button)return
 const img=button.querySelector('img'),full=dialog.querySelector('img')
 full.src=img.src;full.alt=img.alt
 dialog.querySelector('p').replaceChildren(...button.parentElement.querySelector('figcaption').cloneNode(true).childNodes)
 dialog.showModal()
 }
 const filter=document.querySelector('#countryFilter')
 function applyFilter(){
 let total=0
 for(const card of grid.children){
 card.hidden=!!filter.value&&card.dataset.country!==filter.value
 if(!card.hidden)total++
 }
 document.querySelector('#noPhotos').hidden=total!==0
 const lang=document.documentElement.lang
 document.querySelector('#photoCount').textContent=lang==='he'?(total===1?'תמונה אחת':total+' תמונות'):total+(total===1?' photo':' photos')
 }
 filter.addEventListener('change',applyFilter)
 new MutationObserver(applyFilter).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 applyFilter()
 new MutationObserver(()=>{
 for(const label of grid.querySelectorAll('strong[data-fr],small[data-fr]'))label.textContent=label.dataset[document.documentElement.lang]||label.dataset.fr
 }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 let cards=[]
 watchFamilyPhotos(rows=>{
  const additions=familyPhotos(filter,rows)
  const full=dialog.querySelector('img')
  if(cards.some(card=>card.querySelector('img').src===full.src)){
   dialog.close()
   full.removeAttribute('src')
   dialog.querySelector('p').replaceChildren()
  }
  cards.forEach(card=>card.remove())
  cards=[...additions.children]
  grid.prepend(additions)
  applyFilter()
 })
})()
