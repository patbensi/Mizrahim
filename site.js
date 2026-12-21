function toggleCountry(button,id){const panel=document.getElementById(id);const open=panel.classList.toggle("open");button.setAttribute("aria-expanded",String(open));}
  const translations = [...document.querySelectorAll("[data-fr][data-en]")];
  const richTranslations = [...document.querySelectorAll("[data-fr-html][data-en-html]")];
  const langToggle = document.getElementById("langToggle");
  let currentLang = localStorage.getItem("mizrahim-language") || "fr";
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
    langToggle.textContent = lang === "fr" ? "EN" : "FR";
    langToggle.setAttribute("aria-label", lang === "fr" ? "Passer en anglais" : "Switch to French");
  }
  setLanguage(currentLang);
  langToggle.addEventListener("click", () => setLanguage(currentLang === "fr" ? "en" : "fr"));
  const samePerson = document.getElementById("samePerson");
  if (samePerson) {
    const identityFields = document.getElementById("witnessIdentityFields");
    const links = [["nom_contact", "nom_temoin"], ["prenom_contact", "prenom_temoin"], ["age_contact", "age_temoin"], ["residence_contact", "residence_actuelle"]];
    const syncIdentity = () => {
      identityFields.hidden = samePerson.checked;
      if (samePerson.checked) links.forEach(([source, target]) => {
        document.querySelector(`[name="${target}"]`).value = document.querySelector(`[name="${source}"]`).value;
      });
    };
    samePerson.addEventListener("change", syncIdentity);
    links.forEach(([source]) => document.querySelector(`[name="${source}"]`).addEventListener("input", syncIdentity));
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
  const buttons=slides.map((slide,i)=>{
    const button=document.createElement('button');
    button.type='button';
    const img=new Image();
    img.src=slide.querySelector('img').src;
    img.alt='';
    button.append(img);
    button.onclick=()=>show(i);
    thumbs.append(button);
    return button;
  });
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
    count.setAttribute('aria-live',playing?'off':'polite');
    count.textContent=(index+1)+' / '+slides.length;
    pause.textContent=playing?'Ⅱ':'▶';
    pause.title=playing?(en?'Pause slideshow':'Mettre en pause'):(en?'Play slideshow':'Lancer le diaporama');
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

// Preserve the original home link and its bilingual accessible name.
const masthead = document.querySelector('.topbar .brand');
if (masthead && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const nameNode = [...masthead.childNodes].find(n => n.nodeType === 3 && n.textContent.trim() === 'MIZRAHIM');
  if (nameNode) {
    const word = document.createElement('span');
    word.className = 'brand-word';
    word.setAttribute('aria-hidden', 'true');
    [...nameNode.textContent.trim()].forEach((letter, i) => {
      const glyph = document.createElement('span');
      glyph.textContent = letter;
      glyph.style.setProperty('--delay', (220 + i * 85) + 'ms');
      word.append(glyph);
    });
    nameNode.replaceWith(word);
    masthead.classList.add('brand-intro');
  }
}
