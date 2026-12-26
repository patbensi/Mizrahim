window.offrirRestauration=function({ticket,expires},photo,ratio,consent,colorize=false){
 const filename=colorize?'Mizrahim-colorisation-IA.jpg':'Mizrahim-restauration-IA.jpg'
 if(consent!==true)return
 const lang=document.documentElement.lang
 const t=(fr,en,he)=>({en,he}[lang]||fr)
 const section=document.createElement('section')
 section.className='restauration'
 function el(tag,text,parent=section){
  const node=document.createElement(tag)
  node.textContent=text
  parent.append(node)
  return node
 }
 const form=document.querySelector('#albumForm')
 form.after(section)
 el('small',t('CADEAU DE MIZRAHIM','A GIFT FROM MIZRAHIM','מתנה ממזרחים'))
 el('h2',t('Redonnez vie à vos souvenirs','Bring your memories to life','החזירו את הזיכרונות לחיים'))
 const loader=el('div','')
 loader.className='ia-loader'
 loader.setAttribute('aria-hidden','true')
 el('span','✦',loader)
 let url
 const status=el('p','');status.setAttribute('role','status')
 function expire(){
  loader.remove();photo=null
  status.textContent=t('Le délai de téléchargement est écoulé.','Download expired.','זמן ההורדה הסתיים.')
 }
 async function start(){
  if(Date.now()>expires)return expire()
  status.textContent=t('Restauration en cours… Gardez cette page ouverte.','Restoring… Keep this page open.','השחזור מתבצע… השאירו את הדף פתוח.')
  try{
   const format=ratio>1.22?'1536x1024':ratio<.82?'1024x1536':'1024x1024'
   const r=await fetch('/api/photos',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'restore',photo,ticket,format,consent:colorize?'colorization-v1':'restoration-v1'})})
   if(r.status===429){
    const detail=await r.json().catch(()=>null)
    if(['daily','monthly'].includes(detail?.limit))throw detail.limit
   }
   if(!r.ok||!r.headers.get('content-type')?.startsWith('image/jpeg'))throw r.status
   const jpeg=await r.blob()
   url=URL.createObjectURL(jpeg)
   const after=new Image();after.src=url;await after.decode()
   after.alt=t('Version restaurée par IA','AI restoration','שחזור בבינה מלאכותית')
   after.className='ia-result'
   loader.replaceWith(after)
   status.textContent=colorize?t('Votre photo restaurée et colorisée est prête.','Your restored and colorized photo is ready.','התמונה המשוחזרת והצבועה מוכנה.'):t('Votre photo restaurée est prête.','Your restored photo is ready.','התמונה המשוחזרת מוכנה.')
   const mobile=el('div','')
   const android=/Android/i.test(navigator.userAgent)
   if(android||navigator.maxTouchPoints>0||window.matchMedia('(pointer: coarse)').matches){
    const ios=!android&&(/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel')
    const fallback=t('Appuyez longuement sur la photo pour afficher les options d’enregistrement, ou utilisez le téléchargement ci-dessous.','Touch and hold the photo for saving options, or download it below.','לחצו לחיצה ארוכה על התמונה לאפשרויות שמירה או הורידו אותה למטה.')
    const help=el('small',fallback,mobile)
    help.setAttribute('role','status')
    try{
     const files=[new File([jpeg],filename,{type:'image/jpeg'})]
     if(navigator.share&&navigator.canShare?.({files})){
      const save=el('button',ios?t('Enregistrer dans Photos','Save to Photos','שמירה בתמונות'):android?t('Partager vers Google Photos ou une autre appli','Share to Google Photos or another app','שיתוף ב־Google Photos או ביישום אחר'):t('Enregistrer ou partager','Save or share','שמירה או שיתוף'),mobile)
      save.type='button'
      mobile.prepend(save)
      help.textContent=ios?t('Dans le menu de partage, choisissez « Enregistrer l’image ».','Choose “Save Image” in the share menu.','בחרו בשמירת התמונה בתפריט השיתוף.'):android?t('Sélectionnez Google Photos si elle est proposée, puis confirmez l’ajout.','Select Google Photos if available, then confirm.','בחרו ב־Google Photos אם האפשרות זמינה ואשרו.'):t('Choisissez une application dans le menu de partage.','Choose an app in the share menu.','בחרו יישום בתפריט השיתוף.')
      save.onclick=async()=>{
       save.disabled=true
       try{await navigator.share({files})}
       catch(err){if(err.name!=='AbortError')help.textContent=fallback}
       finally{save.disabled=false}
      }
     }
    }catch{help.textContent=fallback}
   }
   const link=el('a',(android?t('↓ Enregistrer sur mon appareil','↓ Save to device','↓ שמירה במכשיר'):t('↓ Télécharger la photo restaurée','↓ Download restored photo','↓ הורדת התמונה המשוחזרת'))+' · '+after.naturalWidth+' × '+after.naturalHeight+' px')
   link.href=url;link.download=filename
   if(android){
    const guide=el('small',t('Retrouvez votre photo dans Fichiers → Téléchargements. Dans Google Photos, consultez Collections → Sur cet appareil.','Look in Files → Downloads or Google Photos → Collections → On this device.','חפשו בקבצים ← הורדות או ב־Google Photos ← אוספים ← במכשיר הזה.'))
    mobile.prepend(link,guide)
   }
   const hint=el('small',t('Téléchargement privé pendant 30 minutes. Enregistrez la photo avant de quitter cette page.','Private download for 30 minutes. Save before leaving this page.','הורדה פרטית למשך 30 דקות. שמרו לפני היציאה.'))
   setTimeout(()=>{URL.revokeObjectURL(url);after.remove();mobile.remove();link.remove();hint.remove();expire()},1800000)
  }catch(code){
   loader.remove();if(url)URL.revokeObjectURL(url)
   status.textContent=code==='daily'?t('Votre photo est enregistrée. Les 10 essais du jour pour cette adresse IP ont été utilisés. Les restaurations reprendront à minuit UTC.','Your photo is saved. All 10 attempts for this IP address have been used today. Restorations resume at midnight UTC.','התמונה נשמרה. נוצלו כל 10 הניסיונות היומיים לכתובת IP זו. השירות יתחדש בחצות לפי שעון UTC.'):
    code==='monthly'?t('Votre photo est enregistrée. Le site a atteint son plafond mensuel de restauration. Le service reprendra le 1ᵉʳ du mois prochain à minuit UTC.','Your photo is saved. The site has reached its monthly restoration limit. Service resumes on the first of next month at midnight UTC.','התמונה נשמרה. האתר הגיע למכסת השחזורים החודשית. השירות יתחדש בראשון לחודש הבא בחצות לפי שעון UTC.'):
    code===429?t('Quota atteint. Votre dépôt reste enregistré.','Limit reached. Your submission is saved.','המכסה מוצתה. התמונה נשמרה.'):t('Restauration indisponible. Votre dépôt reste enregistré.','Restoration unavailable. Your submission is saved.','השחזור אינו זמין. התמונה נשמרה.')
  }finally{photo=null}
 }
 return start()
}

{
 const slider=document.querySelector('#exemple-ia input')
 if(slider){
  slider.oninput=()=>{
   const box=slider.parentElement
   box.style.setProperty('--split',slider.value+'%')
   const labels=box.querySelectorAll('span')
   labels[0].hidden=slider.value<25
   labels[1].hidden=slider.value>70
  }
  slider.oninput()
 }
}

{
 const modes=document.querySelectorAll('#exemple-ia .demo-modes button')
 const picture=document.querySelector('#exemple-ia .duo img')
 const badge=document.querySelector('#exemple-ia .duo span+span')
 if(modes.length && picture && badge){
  const originalLabel={...badge.dataset},originalAlt={...picture.dataset}
  const mono=picture.getAttribute('src')
  modes.forEach((button,index)=>button.addEventListener('click',()=>{
   const lang=document.documentElement.lang||'fr'
   modes.forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
   picture.src=index?'exemple-colorise.png':mono
   Object.assign(badge.dataset,index?{fr:'Colorisée par IA',en:'AI colorized',he:'צביעה בבינה מלאכותית'}:originalLabel)
   Object.assign(picture.dataset,index?{frAlt:'Portrait du couple restauré et colorisé par IA',enAlt:'Couple restored and colorized by AI',heAlt:'תמונת הזוג לאחר שחזור וצביעה בבינה מלאכותית'}:originalAlt)
   picture.alt=picture.dataset[lang+'Alt']||picture.dataset.frAlt
   badge.textContent=badge.dataset[lang]||badge.dataset.fr
  }))
 }
}
