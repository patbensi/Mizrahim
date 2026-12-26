(()=>{
 const form=document.querySelector('#albumForm'), picker=form.querySelector('#files'), button=form.querySelector('[type=submit]');
 const previews=form.querySelector('#previews'), error=form.querySelector('#fileError'), result=form.querySelector('#result');
 const msg=(fr,en,he)=>({fr,en,he})[document.documentElement.lang];
 const title=document.querySelector('.restore-intro strong')
 const choice=form.querySelector('#photoChoice'),terms=form.querySelector('#aiTerms'),consent=form.querySelector('#aiConsent')
 const wantsAI=()=>!choice.hidden&&form.elements.version.value==='restore'
 function syncChoice(){
   terms.hidden=!wantsAI()
   consent.required=!terms.hidden
   if(terms.hidden)consent.checked=false
 }
 choice.addEventListener('change',syncChoice)
 form.addEventListener('reset',()=>queueMicrotask(syncChoice))
 window.addEventListener('pageshow',syncChoice)
 fetch('/api/photos',{cache:'no-store'}).then(r=>r.json()).then(data=>{
   if(!data.restoration||!title)return
   choice.hidden=false;syncChoice()
   Object.assign(title.dataset,{fr:'Restauration offerte par MIZRAHIM',en:'Free restoration by MIZRAHIM',he:'שחזור במתנה ממזרחים'})
   title.textContent=title.dataset[document.documentElement.lang]||title.dataset.fr
 }).catch(()=>{})
 const story=form.elements.story, count=document.getElementById('storyCount');
 function updateCount(){count.textContent=story.value.length+' / '+story.maxLength}
 story.addEventListener('input',updateCount);
 form.addEventListener('reset',()=>queueMicrotask(updateCount));
 window.addEventListener('pageshow',updateCount);
 updateCount();
 const country=form.elements.country, custom=form.elements.countryName;
 function syncCountry(){
   const show=country.value==='ZZ';
   custom.parentElement.hidden=!show;
   custom.parentElement.style.display=show?'':'none';
   custom.required=show;
   custom.disabled=!show||busy;
   custom.setCustomValidity(show&&!/^(?=.*\p{L})[\p{L}\p{M} .’'(),ʻʼ‐‑–-]+$/u.test(custom.value.trim())?msg('Indiquez un nom de pays.','Enter a country name.','הזינו שם מדינה.'):'');
 }
 country.addEventListener('change',syncCountry);
 custom.addEventListener('input',syncCountry);
 form.addEventListener('reset',()=>queueMicrotask(syncCountry));
 window.addEventListener('pageshow',syncCountry);
 let photos=[],busy=false; syncCountry();
 function lock(value){
   busy=value;
   for(const field of form.elements) field.disabled=value;
   syncCountry();
 }
 function render(){
   previews.replaceChildren();
   for(const photo of photos){
     const item=document.createElement('div'),image=new Image(),remove=document.createElement('button');
     image.src=photo.url;image.alt=photo.file.name;
     remove.type='button'; remove.textContent='×';
     remove.ariaLabel=msg('Retirer ','Remove ','הסרה ')+photo.file.name;
     remove.onclick=()=>{photos.splice(photos.indexOf(photo),1);URL.revokeObjectURL(photo.url);error.textContent='';render()};
     item.append(image,remove);previews.append(item);
   }
 }
 picker.onchange=async()=>{
   const batch=[...picker.files];picker.value='';error.textContent=result.textContent='';
   if(photos.length+batch.length>5){error.textContent=msg('5 photos maximum.','Up to 5 photos.','עד 5 תמונות.');return}
   lock(true);
   for(const file of batch){
     const url=URL.createObjectURL(file), img=new Image();
     try{
       if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>8000000)throw Error();
       img.src=url;await img.decode();
       photos.push({file,url});
     }catch{
       URL.revokeObjectURL(url);
       error.textContent+=file.name+msg(' — fichier refusé. Vérifiez le format et la taille. ',' — check file type and size. ',' — בדקו את סוג וגודל הקובץ. ');
     }
   }
   render();lock(false);
 };
 document.getElementById('langToggle').addEventListener('click',()=>{if(!busy)render()});
 form.onsubmit=async e=>{
   e.preventDefault();if(busy)return;
   if(!photos.length){error.textContent=msg('Choisissez une photo.','Choose a photo.','בחרו תמונה.');picker.focus();return}
   const restore=wantsAI()&&consent.checked
   let remaining=restore?3:0,unavailable=false
   const data=new FormData(form);data.delete('version');
   lock(true);result.textContent=msg('Envoi…','Sending…','שולח…');
   try{
    while(photos.length){
     const img=new Image();img.src=photos[0].url;await img.decode();
     const canvas=document.createElement('canvas');
     let scale=Math.min(1,3600/Math.max(img.naturalWidth,img.naturalHeight)),photo;
     do{
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
      photo=canvas.toDataURL('image/jpeg',.93).split(',')[1];scale*=.8;
     }while(photo.length>4200000);
     const response=await fetch('/api/photos',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...Object.fromEntries(data),photo})});
     const receipt=await response.json()
     if(!response.ok||!receipt.saved)throw Error()
     if(remaining>0){
      remaining--
      try{
       if(receipt.restoration)window.offrirRestauration(receipt.restoration,photo,img.naturalWidth/img.naturalHeight,restore)
       else unavailable=true
      }catch{unavailable=true}
     }
     URL.revokeObjectURL(photos.shift().url);render();lock(true);
    }
     photos.forEach(photo=>URL.revokeObjectURL(photo.url)); photos=[];render();form.reset();error.textContent='';
     result.textContent=msg('Merci ! Photos reçues. Notre équipe les examinera avant publication.','Thank you! Photos received for review.','תודה! התמונות התקבלו לבדיקה.');
     if(unavailable)result.textContent+=msg(' Restauration indisponible pour certaines photos.',' Restoration unavailable for some photos.',' השחזור אינו זמין לחלק מהתמונות.')
     if(restore)result.scrollIntoView({block:'start'})
   }catch{
     result.textContent=msg('Envoi incomplet. Vérifiez le serveur et réessayez.','Upload incomplete. Check the server and retry.','השמירה נכשלה. בדקו את השרת ונסו שוב.');
   }finally{lock(false)}
 };
 button.disabled=false;
})();
