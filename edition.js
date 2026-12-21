const pictures=[...document.querySelectorAll('.history-carousel-slide img')], captions=[['Près d’Aden, novembre 1949','Near Aden, November 1949'],['Tripoli, 1911–1912','Tripoli, 1911–1912'],['Opération Tapis volant','Operation Magic Carpet'],['Famille Dangoor, Bagdad','Dangoor family, Baghdad']];
const stage=document.querySelector('#archive'), toggle=document.querySelector('#autoplay'), legend=document.querySelector('#legend');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let position=0, timer, visible=true, playing=!motion.matches;
const frames=pictures.map((picture,i)=>{
 if(!i)return stage.firstElementChild;
 const frame=new Image();
 frame.src=picture.src;
 stage.append(frame);
 return frame;
});
function schedule(){
 clearTimeout(timer);
 if(playing && visible && !document.hidden && !document.querySelector('#film').open)
  timer=setTimeout(()=>change(1),6500);
}
function change(step){
 position=(position+step+frames.length)%frames.length;
 const en=document.documentElement.lang==='en';
 frames.forEach((frame,i)=>{
  frame.alt=i===position?pictures[i].alt:'';
  frame.classList.toggle('shown',i===position);
 });
 document.querySelector('#counter').textContent=String(position+1).padStart(2,'0');
 legend.setAttribute('aria-live',playing?'off':'polite');
 legend.textContent=captions[position][en?1:0];
 toggle.title=playing?(en?'Pause slideshow':'Mettre en pause'):(en?'Play slideshow':'Lancer le diaporama');
 toggle.setAttribute('aria-label',toggle.title);
 toggle.innerHTML='<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="'+(playing?'M3 2h3v12H3zM10 2h3v12h-3z':'M3 1L15 8 3 15Z')+'"/></svg>';
 schedule();
}
toggle.onclick=()=>{playing=!playing;change(0)};
motion.addEventListener('change',()=>{playing=!motion.matches;change(0)});
document.addEventListener('visibilitychange',schedule);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(stage);
new MutationObserver(schedule).observe(document.querySelector('#film'),{attributes:true,attributeFilter:['open']});
change(0);
document.querySelector('#langToggle').addEventListener('click',()=>change(0));
document.querySelector('#back').onclick=()=>change(-1);
document.querySelector('#forward').onclick=()=>change(1);
const modal=document.querySelector('#film');
document.querySelector('#watch').onclick=()=>{
 modal.innerHTML='<button aria-label="Fermer / Close">×</button><iframe title="Mizrahim" allow="autoplay; fullscreen" src="https://www.youtube-nocookie.com/embed/qRQ7utdMOIg?autoplay=1"></iframe><a href="https://www.youtube.com/watch?v=qRQ7utdMOIg" target="_blank">YouTube</a>';
 modal.showModal();
};
modal.onclick=e=>{if(e.target===modal||e.target.tagName==='BUTTON')modal.close()};
modal.onclose=()=>modal.replaceChildren();
