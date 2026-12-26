window.offrirRestauration=function({ticket,expires},photo,ratio){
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
 const preview=el('img','')
 preview.alt=t('Photo déposée','Submitted photo','התמונה שנשלחה')
 preview.src='data:image/jpeg;base64,'+photo
 const options=el('div','')
 el('p',t('Votre photo est reçue. Si vous le souhaitez, une copie pourra être restaurée gratuitement. L’IA peut modifier des visages ou des détails historiques. L’original reste conservé.','Your photo was received. You can restore a copy for free. AI may change faces or historical details. We keep the original.','התמונה התקבלה. אפשר לשחזר עותק ללא תשלום. בינה מלאכותית עלולה לשנות פנים או פרטים היסטוריים. המקור נשמר.'),options)
 const label=el('label','',options)
 const check=el('input','',label);check.type='checkbox'
 label.append(t('J’accepte que cette photo soit transmise à OpenAI pour restauration et que MIZRAHIM conserve la copie restaurée et puisse la publier après validation.','I agree to send this photo to OpenAI for restoration and allow MIZRAHIM to keep and publish the restored copy after review.','אני מסכים/ה להעברת התמונה ל־OpenAI לשחזור ולשמירת העותק המשוחזר ופרסומו על ידי מזרחים לאחר בדיקה.'))
 const start=el('button',t('✧ Restaurer gratuitement ma photo','✧ Restore my photo for free','✧ שחזור התמונה בחינם'),options)
 start.type='button';start.disabled=true
 check.onchange=()=>start.disabled=!check.checked
 el('small',t('Demande possible pendant 30 minutes. Une tentative par photo, trois par jour et par adresse IP, selon les disponibilités.','Available for 30 minutes. One attempt per photo, three per day per IP, subject to availability.','זמין למשך 30 דקות. ניסיון אחד לתמונה, שלושה ביום לכתובת IP, בכפוף לזמינות.'),options)
 const status=el('p','');status.setAttribute('role','status')
 function expire(){
  options.remove();preview.remove();photo=null
  status.textContent=t('Le délai de restauration est écoulé.','The restoration window has ended.','זמן השחזור הסתיים.')
 }
 const timer=setTimeout(expire,Math.max(0,expires-Date.now()))
 start.onclick=async()=>{
  if(!check.checked||start.disabled)return
  clearTimeout(timer);options.remove()
  status.textContent=t('Restauration en cours… Gardez cette page ouverte.','Restoring… Keep this page open.','השחזור מתבצע… השאירו את הדף פתוח.')
  try{
   const format=ratio>1.22?'1536x1024':ratio<.82?'1024x1536':'1024x1024'
   const r=await fetch('/api/photos',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'restore',photo,ticket,format,consent:'restoration-v1'})})
   if(!r.ok||!r.headers.get('content-type')?.startsWith('image/jpeg'))throw r.status
   const url=URL.createObjectURL(await r.blob())
   const after=new Image();after.src=url;await after.decode()
   after.alt=t('Version restaurée par IA','AI restoration','שחזור בבינה מלאכותית')
   const compare=el('div','');compare.className='compare';compare.dir='ltr'
   compare.append(after,preview)
   const slider=el('input','');slider.type='range';slider.value=50;slider.dir='ltr'
   const caption=t('Original à gauche · Restauration IA à droite','Original left · AI restoration right','מקור משמאל · שחזור מימין')
   slider.setAttribute('aria-label',caption)
   slider.oninput=()=>preview.style.clipPath='inset(0 '+(100-slider.value)+'% 0 0)'
   slider.oninput()
   status.textContent=caption
   const link=el('a',t('↓ Télécharger la photo restaurée','↓ Download restored photo','↓ הורדת התמונה המשוחזרת')+' · '+after.naturalWidth+' × '+after.naturalHeight+' px')
   link.href=url;link.download='Mizrahim-restauration-IA.jpg'
   const hint=el('small',t('Téléchargement privé pendant 30 minutes. Enregistrez la photo avant de quitter cette page.','Private download for 30 minutes. Save before leaving this page.','הורדה פרטית למשך 30 דקות. שמרו לפני היציאה.'))
   setTimeout(()=>{URL.revokeObjectURL(url);compare.remove();slider.remove();link.remove();hint.remove();expire()},1800000)
  }catch(code){
   status.textContent=code===429?t('Quota atteint. Votre dépôt reste enregistré.','Limit reached. Your submission is saved.','המכסה מוצתה. התמונה נשמרה.'):t('Restauration indisponible. Votre dépôt reste enregistré.','Restoration unavailable. Your submission is saved.','השחזור אינו זמין. התמונה נשמרה.')
  }finally{photo=null}
 }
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
