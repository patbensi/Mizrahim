const pictures=[...document.querySelectorAll('.history-carousel-slide:not(.album-slide) img')], captions=[['Près d’Aden, novembre 1949','Near Aden, November 1949'],['Tripoli, 1911–1912','Tripoli, 1911–1912'],['Opération Tapis volant','Operation Magic Carpet'],['Famille Dangoor, Bagdad','Dangoor family, Baghdad']];
const stage=document.querySelector('#archive'), legend=document.querySelector('#legend');
captions.splice(1,0,['Le voyage de Tripoli à Haifa','The journey from Tripoli to Haifa']);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const lines=document.querySelectorAll(".exile-lines span");
let lineIndex=0;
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
  timer=setTimeout(()=>change(1),3000);
}
function change(step){
 position=(position+step+frames.length)%frames.length;
 if(lines.length){
  lineIndex=(lineIndex+step+lines.length)%lines.length;
  lines.forEach((line,i)=>line.classList.toggle('current',i===lineIndex));
 }
 const en=document.documentElement.lang==='en';
 for(const i of [position,(position+1)%frames.length]){
  const frame=frames[i]
  if(frame.dataset.source&&!frame.hasAttribute('src'))frame.src=frame.dataset.source
 }
 frames.forEach((frame,i)=>{
  frame.alt=i===position?pictures[i].alt:'';
  frame.classList.toggle('shown',i===position);
 });
 legend.setAttribute('aria-live',playing?'off':'polite');
 const title=pictures[position].closest("figure").querySelector("figcaption strong");
 legend.textContent=position>=captions.length&&!title?pictures[position].alt.slice(0,40):title?(title.dataset[document.documentElement.lang]||title.textContent):document.documentElement.lang==="he"?["ליד עדן, נובמבר 1949","המסע מטריפולי לחיפה","טריפולי, 1911–1912","מבצע מרבד הקסמים","משפחת דנגור, בגדאד"][position]:captions[position][en?1:0];
 schedule();
}
motion.addEventListener('change',()=>{playing=!motion.matches;change(0)});
document.addEventListener('visibilitychange',schedule);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(stage);
new MutationObserver(schedule).observe(document.querySelector('#film'),{attributes:true,attributeFilter:['open']});
change(0);
document.querySelector('#langToggle').addEventListener('click',()=>change(0));
const modal=document.querySelector('#film');
document.querySelector('#watch').onclick=()=>{
 modal.innerHTML='<button aria-label="Fermer / Close / סגירה">×</button><iframe title="Mizrahim" allow="autoplay; fullscreen" src="https://www.youtube-nocookie.com/embed/qRQ7utdMOIg?autoplay=1"></iframe><a href="https://www.youtube.com/watch?v=qRQ7utdMOIg" target="_blank">YouTube</a>';
 modal.showModal();
};
modal.onclick=e=>{if(e.target===modal||e.target.tagName==='BUTTON')modal.close()};
modal.onclose=()=>modal.replaceChildren();

const initialCount=frames.length
function updateAlbum(){
 const current=pictures[position].src
 pictures.splice(initialCount)
 frames.splice(initialCount).forEach(frame=>frame.remove())
 const slides=window.albumSlides
 for(const slide of slides){
  const img=slide.querySelector('img')
  pictures.push(img)
  const frame=new Image()
  frame.alt=''
  frame.dataset.source=img.src
  frames.push(frame)
  stage.append(frame)
 }
 position=Math.max(0,pictures.findIndex(img=>img.src===current))
 change(0)
}
window.addEventListener('album-updated',updateAlbum)
if(window.albumSlides)updateAlbum()
