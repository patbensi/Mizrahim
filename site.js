function toggleCountry(button,id){const panel=document.getElementById(id);const open=panel.classList.toggle("open");button.setAttribute("aria-expanded",String(open));}
  const translations = [...document.querySelectorAll("[data-fr][data-en]")];
  const richTranslations = [...document.querySelectorAll("[data-fr-html][data-en-html]")];
  const langToggle = document.getElementById("langToggle");
  const requestedLanguage = new URLSearchParams(location.search).get("lang");
  let currentLang = requestedLanguage || localStorage.getItem("mizrahim-language") || "fr";
  function setLanguage(lang){
    currentLang = lang;
    localStorage.setItem("mizrahim-language", lang);
    document.documentElement.lang = lang;
    translations.forEach(el => {
      const value = el.getAttribute("data-" + lang);
      if (value !== null) {
        // Preserve nested small labels and inline markup where present.
        if (el.children.length === 0) el.textContent = value;
        else {
          const nested = el.querySelector("small");
          if (nested && el.childNodes.length) {
            const textNode = [...el.childNodes].find(n => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
            if (textNode) textNode.textContent = value;
          } else el.textContent = value;
        }
      }
    });
    richTranslations.forEach(el => {
      el.innerHTML = el.getAttribute("data-" + lang + "-html");
    });
    document.querySelectorAll("[data-fr-placeholder][data-en-placeholder]").forEach(el => {
      el.placeholder = el.getAttribute("data-" + lang + "-placeholder");
    });
    document.querySelectorAll("[data-fr-alt][data-en-alt]").forEach(el => {
      el.alt = el.getAttribute("data-" + lang + "-alt");
    });
    document.querySelectorAll("[data-fr-aria-label][data-en-aria-label]").forEach(el => {
      el.setAttribute("aria-label", el.getAttribute("data-" + lang + "-aria-label"));
    });
    document.querySelectorAll("[data-fr-title][data-en-title]").forEach(el => {
      el.setAttribute("title", el.getAttribute("data-" + lang + "-title"));
    });
    document.querySelectorAll("meta[data-fr-content][data-en-content]").forEach(el => {
      el.setAttribute("content", el.getAttribute("data-" + lang + "-content"));
    });
    document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
    langToggle.querySelectorAll("button").forEach(button => button.setAttribute("aria-pressed",button.lang===lang));
  }
  setLanguage(["fr","en","he"].includes(currentLang) ? currentLang : "fr");
  langToggle.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button) {
      setLanguage(button.lang);
      const url = new URL(location.href);
      if (url.searchParams.has("lang")) {
        url.searchParams.set("lang", button.lang);
        history.replaceState(null, "", url);
      }
    }
  });
  const samePerson = document.getElementById("samePerson");
  if (samePerson) {
    const identityFields = document.getElementById("witnessIdentityFields");
    const links = [["nom_contact", "nom_temoin"], ["prenom_contact", "prenom_temoin"], ["annee_naissance_contact", "annee_naissance_temoin"], ["residence_contact", "residence_actuelle"], ["email_contact", "email_temoin"], ["telephone_contact", "telephone_temoin"], ["pays_contact", "pays_temoin"]];
    const form = samePerson.form;
    const year = new Date().getFullYear();
    for (const input of form.querySelectorAll('input[name^="annee_naissance_"]')) {
      input.min = year - 120;
      input.max = year;
    }
    const syncIdentity = () => {
      identityFields.hidden = samePerson.checked;
      identityFields.querySelectorAll("input").forEach(field => field.disabled = samePerson.checked);
    };
    form.addEventListener("change", syncIdentity);
    window.addEventListener("pageshow", syncIdentity);
    syncIdentity();
    form.addEventListener("formdata", ({formData}) => {
      if (samePerson.checked) {
        links.forEach(([source, target]) => formData.set(target, formData.get(source)));
      } else {
        formData.delete("temoin_est_contact");
      }
    });
  }
const gallery=document.querySelector('.history-carousel');
if(gallery){
  const stage=gallery.querySelector('#historyCarousel');
  const slides=[...stage.querySelectorAll('figure')];
  const thumbs=gallery.querySelector('.thumbnails');
  const count=gallery.querySelector('.history-carousel-count');
  const pause=gallery.querySelector('.gallery-pause');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let index=0,playing=!reduce.matches,visible=false,timer;
  function thumbnail(slide,i){
    const button=document.createElement('button');
    button.type='button';
    const img=new Image();
    img.loading='lazy';
    img.src=slide.querySelector('img').src;
    img.alt='';
    button.append(img);
    button.onclick=()=>show(i);
    thumbs.append(button);
    return button;
  }
  const buttons=slides.map(thumbnail);
  function schedule(){
    clearTimeout(timer);
    if(playing && visible && !document.hidden)
      timer=setTimeout(()=>show(index+1),3000);
  }
  function show(n){
    index=(n+slides.length)%slides.length;
    const en=document.documentElement.lang==='en';
    slides.forEach((slide,i)=>{
      slide.setAttribute('aria-hidden',i!==index);
      buttons[i].setAttribute('aria-pressed',i===index);
      buttons[i].setAttribute('aria-label',(i+1)+' · '+slide.querySelector('img').alt);
    });
    const active=buttons[index];
    if(active.offsetLeft<thumbs.scrollLeft || active.offsetLeft+active.offsetWidth>thumbs.scrollLeft+thumbs.clientWidth)
      thumbs.scrollLeft=active.offsetLeft-(thumbs.clientWidth-active.offsetWidth)/2;
    count.setAttribute('aria-live',playing?'off':'polite');
    count.textContent=(index+1)+' / '+slides.length;
    pause.textContent=playing?'Ⅱ':'▶';
    pause.title=currentLang==='he'?(playing?'השהיית המצגת':'הפעלת המצגת'):playing?(en?'Pause slideshow':'Mettre en pause'):(en?'Play slideshow':'Lancer le diaporama');
    pause.setAttribute('aria-label',pause.title);
    schedule();
  }
  pause.onclick=()=>{playing=!playing;show(index)};
  gallery.querySelector('.history-carousel-prev').onclick=()=>show(index-1);
  gallery.querySelector('.history-carousel-next').onclick=()=>show(index+1);
  gallery.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    show(index+(e.key==='ArrowRight'?1:-1));
    if(thumbs.contains(e.target))buttons[index].focus();
  });
  let start;
  stage.addEventListener('touchstart',e=>{start=e.touches[0]},{passive:true});
  stage.addEventListener('touchend',e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start.clientX;
    if(Math.abs(dx)>45 && Math.abs(dx)>Math.abs(e.changedTouches[0].clientY-start.clientY))show(index+(dx<0?1:-1));
    start=null;
  });
  document.addEventListener('visibilitychange',schedule);
  reduce.addEventListener('change',()=>{playing=!reduce.matches;show(index)});
  document.getElementById('langToggle').addEventListener('click',()=>show(index));
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()},{threshold:.2}).observe(stage);
  show(0);
  const baseCount=slides.length
  loadAlbumSlides(extra=>{
    const current=slides[index].querySelector('img').src
    slides.splice(baseCount).forEach(node=>node.remove())
    buttons.splice(baseCount).forEach(node=>node.remove())
    for(const slide of extra){
      slide.setAttribute('aria-hidden','true')
      buttons.push(thumbnail(slide,slides.length))
      slides.push(slide)
      stage.append(slide)
    }
    show(Math.max(0,slides.findIndex(slide=>slide.querySelector('img').src===current)))
    window.albumSlides=extra
    window.dispatchEvent(new Event('album-updated'))
  }).catch(()=>{})
}
  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
const tabs = document.querySelectorAll('.tabs a');
function highlight(){
 const page=location.pathname.split('/').pop()||'index.html';
 const project=document.getElementById('projet');
 const active=project && project.getBoundingClientRect().top<=document.querySelector('.tabs').offsetHeight+30 ? 'index.html#projet':page;
 for(const link of tabs){
   if(link.getAttribute('href')===active)link.setAttribute('aria-current',active.includes('#')?'location':'page');
   else link.removeAttribute('aria-current');
 }
}
highlight();
window.addEventListener('scroll',highlight,{passive:true});
window.addEventListener('resize',highlight);
window.addEventListener('load',highlight);

async function loadAlbumSlides(update){
  const response=await fetch('phototheque.html')
  if(!response.ok)return []
  const template=document.createElement('template')
  template.innerHTML=await response.text()
  const source=template.content
  const grid=source.querySelector('#routes')
  const filter=source.querySelector('#countryFilter')
  let observer
  watchFamilyPhotos(rows=>{
  const entries=grid.cloneNode(true)
  entries.prepend(familyPhotos(filter,rows))
  const extra=[]
  const seen=new Set([...document.querySelectorAll('#historyCarousel figure:not(.album-slide) img')].map(img=>img.getAttribute('src')))
  for(const entry of entries.querySelectorAll('figure')){
    const img=entry.querySelector('img'),caption=entry.querySelector('figcaption')
    const src=img?.getAttribute('src')
    if(!src||!caption||seen.has(src))continue
    seen.add(src)
    const slide=document.createElement('figure')
    slide.className='history-carousel-slide album-slide'
    img.loading='lazy'
    caption.querySelector('span')?.classList.add('history-carousel-caption')
    caption.querySelector('small')?.classList.add('history-carousel-credit')
    slide.append(img,caption)
    extra.push(slide)
  }
  function translate(){
    const lang=document.documentElement.lang
    for(const slide of extra){
      for(const el of slide.querySelectorAll('[data-fr]'))el.textContent=el.dataset[lang]||el.dataset.fr
      const img=slide.querySelector('img')
      if(img.dataset.frAlt)img.alt=img.getAttribute('data-'+lang+'-alt')||img.dataset.frAlt
    }
  }
  translate()
  observer?.disconnect()
  observer=new MutationObserver(translate)
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
  update(extra)
  })
}

// La lumière des souvenirs — lecture automatique selon les autorisations du navigateur.
;(()=>{
 const languages=document.querySelector('.navtools #langToggle')
 if(!languages)return
 const button=document.createElement('button')
 button.type='button'
 button.id='musique'
 button.style.cssText='display:grid;place-items:center;width:30px;height:30px;padding:0;border:1px solid #8d1b3633;border-radius:50%;background:#fffaf0;color:#831631;cursor:pointer'
 languages.before(button)
 const track=new Audio()
 track.preload='none'
 const limit=60
 track.loop=false
 track.volume=.20
 track.src='/mizrahim.mp3?v=fluide1'
 let failed=false
 function render(){
  const playing=!track.paused
  const labels={
   fr:['Écouter la musique','Mettre la musique en pause','Lecture impossible, réessayer'],
   en:['Play music','Pause music','Playback failed, retry'],
   he:['השמעת מוזיקה','השהיית מוזיקה','ההשמעה נכשלה, נסו שוב']
  }
  const action=(labels[document.documentElement.lang]||labels.fr)[failed?2:playing?1:0]
  button.title=action+' — La lumière des souvenirs'
  button.setAttribute('aria-label',button.title)
  button.style.background=playing?'#831631':'#fffaf0'
  button.style.color=playing?'#fffaf0':'#831631'
  button.innerHTML='<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">'+
    (failed?'<path d="M11 3h2v12h-2zm0 15h2v3h-2z"/>':playing?'<path d="M6 4h4v16H6zm8 0h4v16h-4z"/>':'<path d="M9 5v11a4 3 0 1 0 2 2.6V9l8-2v7a4 3 0 1 0 2 2.6V2z"/>')+'</svg>'
 }
 const pref='mizrahim-music',position=pref+'-time'
 function read(key){try{return sessionStorage.getItem(key)}catch{return null}}
 function save(key,value){try{sessionStorage.setItem(key,String(value))}catch{}}
 let waiting=false,attempt=0
 function stop(){
  attempt++
  waiting=false
  track.pause()
 }
 async function start(){
  const id=++attempt
  waiting=false
  if(failed)track.load()
  failed=false
  try{await track.play()}catch(err){
   if(id!==attempt)return
   waiting=err.name==='NotAllowedError'
   failed=!waiting&&err.name!=='AbortError'
  }
  render()
 }
 function finish(){
  stop()
  track.currentTime=0
  save(position,0)
  save(pref,'off')
  render()
 }
 track.ontimeupdate=()=>{if(track.currentTime>=limit)finish()}
 function enter(){
  const time=Number(read(position))
  if(time>=limit)return finish()
  track.currentTime=time>0?time:0
  if(read(pref)!=='off')start()
 }
 button.onclick=()=>{
  if(!track.paused){save(pref,'off');stop()}
  else{save(pref,'on');start()}
 }
 track.onplay=track.onpause=render
 new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 render()
 document.addEventListener('click',e=>{
  if(e.target.closest('#watch,video,audio'))return stop()
  if(waiting&&!button.contains(e.target))start()
 },true)
 document.addEventListener('play',e=>{if(e.target.matches('video,audio'))stop()},true)
 window.addEventListener('pagehide',()=>{
  save(position,track.currentTime)
  stop()
 })
 window.addEventListener('pageshow',e=>{if(e.persisted)enter()})
 enter()
})()

;(()=>{
 if(location.hostname!=='www.mizrahim.org'||navigator.globalPrivacyControl||navigator.doNotTrack==='1')return
 const va=window.va=window.va||function(...args){(window.vaq=window.vaq||[]).push(args)}
 // Never send form values, search parameters or fragments.
 va('beforeSend',event=>{
  const url=new URL(event.url,location.origin)
  event.url=url.origin+url.pathname
  return event
 })
 const script=document.createElement('script')
 script.src='/_vercel/insights/script.js'
 script.defer=true
 document.head.append(script)
 const links={'soutenir.html':'Soutien','temoins.html':'Temoignage','photos.html':'Photos','#collecte':'Don'}
 document.addEventListener('click',e=>{
  const target=e.target.closest('a,#watch,.qualita-link')
  if(!target)return
  const href=target.getAttribute('href')||''
  const name=target.id==='watch'?'BandeAnnonce':target.matches('.qualita-link')?'Qualita':Object.hasOwn(links,href)?links[href]:null
  if(name)va('event',{name})
 },true)
})()
