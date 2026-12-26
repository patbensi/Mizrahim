(async()=>{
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
 const additions=document.createDocumentFragment()
 try{
 const r=await fetch('familles.json',{cache:'no-store'})
 if(!r.ok)throw Error()
 for(const x of await r.json()){
 if(!/^famille-[a-f0-9]{64}\.jpg$/.test(x.src))continue
 const figure=document.createElement('figure'),button=document.createElement('button'),img=new Image(),caption=document.createElement('figcaption')
 figure.dataset.country=x.country||''
 img.loading="lazy";img.src=x.src;img.alt=x.caption||'Mizrahim';const title=document.createElement('strong'),text=document.createElement('span')
 text.textContent=x.caption
 if(/^[A-Z]{2}$/.test(x.country)){
 const period=(x.period||'').trim().replace(/^(Janvier|Février|Mars|Avril|Mai|Juin|Juillet|Août|Septembre|Octobre|Novembre|Décembre)\b/,m=>m.toLowerCase())
 for(const lang of ['fr','en','he']){
 const country=new Intl.DisplayNames([lang],{type:'region'}).of(x.country)
 const date=period||{fr:'date inconnue',en:'date unknown',he:'תאריך לא ידוע'}[lang]
 title.dataset[lang]=country+' · '+date
 }
 title.textContent=title.dataset[document.documentElement.lang]||title.dataset.fr
 caption.append(title)
 }
 caption.append(text)
 if(x.familyName){
 const family=document.createElement('strong')
 family.dir='auto';family.style.cssText='display:block;margin-top:5px;color:#8d1b36'
 family.textContent=x.familyName;caption.append(family)
 }
 button.append(img);figure.append(button,caption);additions.append(figure)
 }
 grid.prepend(additions);applyFilter()
 }catch{document.querySelector('#failed').hidden=false}
})()
