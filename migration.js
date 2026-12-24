(()=>{
const fig=document.querySelector('.archive-map-figure');
if(!fig)return;
const image=fig.querySelector('img');
const style=document.createElement('style');
style.textContent=`
.archive-map-figure .atlas{position:relative;isolation:isolate}
.archive-map-figure .atlas img{width:100%;height:auto;display:block;border:0}
.atlas svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.mapbar{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#8d1b36;color:#fff;padding:12px 14px;font:15px/1.35 Georgia,serif}
.mapbar span{flex:1 1 190px}
.mapbar button{font:500 14px Georgia,serif;cursor:pointer;background:transparent;color:#fff;border:1px solid #fbf6f099;padding:9px 12px;border-radius:4px}
.mapbar button:hover,.mapbar button:focus-visible{background:#68152c}
.mapbar button:focus-visible{outline:2px solid #f6eee5}
.archive-map-figure.enlarged{position:fixed;inset:0;margin:0;max-width:none;background:#68152cef;z-index:1000;display:flex;align-items:center;justify-content:center;flex-direction:column}
.enlarged .atlas,.enlarged .mapbar{width:min(100%,calc((100dvh - 115px)*1.1685))}
@media(max-width:600px){.mapbar span{flex-basis:100%}.mapbar button{padding:9px 10px}.mapbar{justify-content:center;text-align:center}}
`;
document.head.append(style);
const box=document.createElement('div');box.className='atlas';
fig.prepend(box);box.append(image);
const ns='http://www.w3.org/2000/svg';
function add(tag,attrs,parent){const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);parent.append(el);return el}
const svg=add('svg',{viewBox:'0 0 1050 898','aria-hidden':'true'},box);
const routes=[
['M153 466 C305 506 550 551 738 494','M287 421 Q518 506 738 494','M385 439 Q585 504 738 494','M458 511 Q620 532 738 494','M696 564 Q744 536 759 495','M774 450 Q745 464 760 491','M808 431 Q805 472 762 490','M897 475 Q823 452 763 489','M927 775 Q781 652 763 497'],
['M129 404 Q90 319 22 264','M162 404 Q171 366 188 335','M167 404 Q204 279 266 200','M285 411 Q259 280 276 199','M289 412 Q299 332 320 292','M458 511 Q350 418 323 292','M399 434 Q381 383 420 322','M696 564 Q573 351 354 294','M696 564 Q605 374 452 317','M774 450 Q563 287 354 286']
];
const gaps=add('clipPath',{id:'migration-gaps',clipPathUnits:'userSpaceOnUse'},add('defs',{},svg));
let cut='M0 0H1050V898H0Z';
for(const [x,y,w,h] of [[88,406,109,48],[232,443,109,48],[408,356,109,49],[651,385,109,48],[822,368,109,48],[406,553,108,48],[644,606,108,48],[793,765,109,49],[916,465,108,48]])cut+='M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z';
add('path',{d:cut,'clip-rule':'evenodd'},gaps);
const layer=add('g',{'clip-path':'url(#migration-gaps)'},svg);
const groups=routes.map((set,j)=>set.map((d,i)=>{
 const g=add('g',{},layer),color=j?'#096769':'#9a1536';
 const path=add('path',{d,fill:'none',stroke:color,'stroke-width':j?4:6,'stroke-linecap':'round','stroke-opacity':.78},g);
 const len=path.getTotalLength();
 const tail=add('path',{d,fill:'none',stroke:j?'#64eee0':'#ffce79','stroke-linecap':'round','stroke-width':j?2.5:4},g);
 const dot=add('g',{},g);
 add('circle',{r:14,fill:color,opacity:.2},dot);
 add('circle',{r:7,fill:j?'#bafff7':'#ffe6a9',stroke:color,'stroke-width':2.5},dot);
 return {g,path,len,tail,dot,offset:i*.13};
}));
const bar=document.createElement('div');bar.className='mapbar';
bar.innerHTML='<span></span><button type="button"></button><button type="button"></button><button type="button"></button>';
fig.append(bar);
const [label,pause,replay,zoom]=bar.children;
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let time=0,last=0,frame=0,active=false,playing=!motion.matches,phase=-1;
function labels(){
 if(document.documentElement.lang==='he'){
  label.textContent=['לישראל','לאירופה וליבשת אמריקה','ההגירה הגדולה · 1945–1975'][phase];
  pause.textContent=playing?'השהיה':'הפעלה';
  replay.textContent='הפעלה מחדש';
  zoom.textContent=fig.classList.contains('enlarged')?'סגירה':'הגדלה';
  return;
 }
 const en=document.documentElement.lang==='en';
 label.textContent=(en?['Routes to Israel','Routes to Europe and the Americas','The great migration · 1945–1975']:['Vers Israël','Vers l’Europe et les Amériques','La grande migration · 1945–1975'])[phase];
 pause.textContent=playing?'Pause':en?'Play':'Lecture';
 replay.textContent=en?'Replay':'Rejouer';
 zoom.textContent=fig.classList.contains('enlarged')?(en?'Close':'Fermer'):(en?'Enlarge':'Agrandir');
}
function draw(){
 const next=time<6?0:time<12?1:2;
 if(next!==phase){phase=next;labels()}
 groups.forEach((items,j)=>items.forEach(({g,path,len,tail,dot,offset})=>{
 const t=time-6*j-offset;
 if(j!==phase||t<0){g.setAttribute('opacity','0');return}
 const p=Math.min(t/3.95,1),dist=p*len,point=path.getPointAtLength(dist);
 g.setAttribute('opacity',Math.min(1,t*5,(6-time+6*j)*2));
 path.setAttribute('stroke-dasharray',dist+' '+(len+1));
 tail.setAttribute('stroke-dasharray',Math.min(dist,38)+' '+(len+1));
 tail.setAttribute('stroke-dashoffset',-Math.max(0,dist-38));
 dot.setAttribute('transform','translate('+point.x+' '+point.y+')');
 }));
}
function tick(now){if(last)time=(time+Math.min(now-last,100)/1000)%14;last=now;draw();frame=requestAnimationFrame(tick)}
function sync(){cancelAnimationFrame(frame);last=0;draw();labels();if(playing&&active&&!document.hidden)frame=requestAnimationFrame(tick)}
pause.onclick=()=>{playing=!playing;sync()};
replay.onclick=()=>{time=0;playing=true;sync()};
function expand(){const open=fig.classList.toggle('enlarged');zoom.setAttribute('aria-expanded',open);labels();if(!open)zoom.focus({preventScroll:true})}
zoom.onclick=expand;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fig.classList.contains('enlarged'))expand()});
document.addEventListener('visibilitychange',sync);
motion.addEventListener('change',()=>{playing=!motion.matches;time=0;sync()});
new MutationObserver(labels).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
new IntersectionObserver(([entry])=>{active=entry.isIntersecting;sync()},{threshold:0.1}).observe(box);
sync();
})();
