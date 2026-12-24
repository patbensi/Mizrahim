(()=>{
const host=document.querySelector('#chronologie');
if(!host)return;
const root=host.attachShadow({mode:'open'});
const data=[
['Algérie','Algeria',140000,130000,1500,1000],
['Égypte','Egypt',75000,15000,1000,400],
['Irak','Iraq',135000,6000,2500,350],
['Liban','Lebanon',5000,6000,3000,400],
['Libye','Libya',38000,3750,100,40],
['Maroc','Morocco',265000,200000,50000,18000],
['Syrie','Syria',30000,5000,4000,4500],
['Tunisie','Tunisia',105000,80000,10000,7000],
['Yémen et Aden','Yemen and Aden',63000,4300,500,500]];
const photos=['dangoor-family.jpg','libya-tripoli-1911-1912.jpg','photo-exil-net.jpg','irak-1950.jpg','maroc-1954.jpg','libye-1956.jpg'];
const credits=[
['Famille Dangoor, Bagdad · Photographe inconnu','Dangoor family, Baghdad · Photographer unknown'],
['Tripoli, 1911–1912 · Agence Rol, K258197','Tripoli, 1911–1912 · Agence Rol, K258197'],
['Près d’Aden, 1949 · Zoltan Kluger / GPO','Near Aden, 1949 · Zoltan Kluger / GPO'],
['Lod, 1950 · Hans Pinn / GPO','Lod, 1950 · Hans Pinn / GPO'],
['Haïfa, 1954 · Fritz Cohen / GPO','Haifa, 1954 · Fritz Cohen / GPO'],
['Beer-Sheva, 1956 · Fritz Cohen / GPO · CC BY-SA 4.0','Beersheba, 1956 · Fritz Cohen / GPO · CC BY-SA 4.0']];
root.innerHTML=`<style>
:host{display:block;margin:46px auto;max-width:980px;color:#8d1b36;font:16px/1.45 var(--serif);scroll-margin-top:16px}
*{box-sizing:border-box}
section{background:#68152c;color:#fbf6f0;position:relative;overflow:hidden}
header,footer,.row{display:flex;align-items:center;justify-content:space-between;gap:8px}
header{padding:16px 4%;border-bottom:1px solid #fbf6f036}
header b{font:normal 1.38rem var(--heading)}
button,select{cursor:pointer;color:inherit;background:#68152c;border:1px solid #fbf6f088;border-radius:4px;padding:10px;font:inherit;font-size:.92rem;min-height:42px}
button:hover,select:hover{background:#8d1b36}
:focus-visible{outline:3px solid #f6eee5;outline-offset:2px}
.film{position:relative;isolation:isolate;min-height:390px;display:flex;align-items:center;padding:35px 5% 55px}
img,.film:after{position:absolute;inset:0 0 0 auto;height:100%;width:65%;object-fit:cover;opacity:0;transition:opacity 1.1s;z-index:-2;filter:sepia(.22)}
img.on{opacity:1}
.film:after{content:'';opacity:1;width:100%;z-index:-1;background:linear-gradient(90deg,#68152c 35%,transparent 77%),linear-gradient(transparent 65%,#68152cdb);filter:none}
article{width:53%;text-shadow:0 2px 6px #280c1555}
h2{font:normal clamp(3rem,6.6vw,5.1rem)/1.04 var(--heading);letter-spacing:normal;margin:12px 0}
p{margin:0;font:1.28rem/1.4 Georgia;max-width:21em}
em{font:600 .94rem Georgia,serif;letter-spacing:.1em;color:#f6eee5}
button:disabled{opacity:.55;cursor:default}small{max-width:92%;position:absolute;bottom:12px;right:4%;font-size:.79rem;text-align:right}
.track{height:5px;background:#fbf6f030;max-width:310px;margin-top:22px}
.track i{display:block;height:100%;background:#f6eee5;transition:width 1.2s ease}
.today img.on{opacity:.42}.end article{width:92%;margin:auto;text-align:center}
.end h2{font:normal clamp(2rem,4vw,3rem)/1.25 var(--heading);white-space:pre-line}
nav{display:flex;position:relative;justify-content:space-between;gap:2px;padding:0 3%}
nav button{flex:1;background:none;border:0;padding:24px 0 8px;position:relative;font-size:.86rem}
nav button:before{content:'';position:absolute;top:10px;left:0;right:0;border-top:1px solid #d6b8bf}
nav button:after{content:'';position:absolute;top:6px;left:calc(50% - 5px);width:10px;height:10px;transform:rotate(45deg);background:#caa6af}
nav [aria-pressed=true]{color:#f6eee5;font-weight:bold}
nav [aria-pressed=true]:after{background:#f6eee5;box-shadow:0 0 0 4px #f6eee52b}
footer{padding:12px 4% 18px;justify-content:center}
footer button{min-width:100px}
details{color:#211e1b;font-size:.9rem;padding:13px 4%;background:#f6eee5}
summary{cursor:pointer;font-weight:bold}details div{margin:10px 0}a{color:#8d1b36}
@media(max-width:670px){header b{font-size:1.05rem}select{max-width:51%;font-size:.85rem}.film{min-height:432px;padding:195px 6% 40px;align-items:center}img{width:100%;height:235px;object-position:center 37%}.film:after{background:linear-gradient(transparent 23%,#68152c 54%)}article,.end article{width:100%}h2{font-size:2.8rem}p{font-size:1.09rem}small{font-size:.75rem}nav{padding:0 1%;display:grid;grid-template-columns:repeat(4,1fr)}nav button{font-size:.75rem}.end{padding-top:45px}.end h2{font-size:1.75rem}footer{padding:8px}footer button{min-width:0;flex:1;font-size:.85rem}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
:host([dir=rtl]) .film{direction:ltr}
:host([dir=rtl]) article,:host([dir=rtl]) small{direction:rtl}
:host([dir=rtl]) em{letter-spacing:normal}
</style>
<section><header><b></b><select></select></header>
<div class="film"><article><em></em><h2></h2><p></p><div class="track"><i></i></div></article><small></small></div>
<nav></nav><footer><button></button><button></button><button></button></footer></section>
<details><summary></summary><div></div><a target="_blank" rel="noopener" href="https://jewishvirtuallibrary.org/jewish-refugees-from-arab-countries">Jewish Virtual Library</a> · <a target="_blank" rel="noopener" href="https://www.imarabe.org/sites/default/files/2024-08/dossier-enseignants-juifs-dorient.pdf">Institut du monde arabe</a> · <a target="_blank" rel="noopener" href="https://www.cbs.gov.il/he/Events/Documents/World%20DellaPergola%202024%20complete.pdf#page=73">World Jewish Population, 2024 (PDF)</a></details>`;
const q=s=>root.querySelector(s),film=q('.film'),sel=q('select'),[prev,play,next]=root.querySelectorAll('footer button');
const imgs=photos.map(src=>{let i=new Image();i.alt='';i.src=src;film.prepend(i);return i});
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let step=0,playing=!motion.matches,visible=false,timer,lang=0;
const tr=(a,b,c)=>[a,b,c][lang];
const heCountries=['אלג׳יריה','מצרים','עיראק','לבנון','לוב','מרוקו','סוריה','תוניסיה','תימן ועדן'];
const heCredits=['משפחת דנגור, בגדאד · צלם לא ידוע','טריפולי, 1911–1912 · Agence Rol, K258197','ליד עדן, 1949 · זולטן קלוגר / לע״מ','לוד, 1950 · הנס פין / לע״מ','חיפה, 1954 · פריץ כהן / לע״מ','באר שבע, 1956 · פריץ כהן / לע״מ · CC BY-SA 4.0'];
const markers=Array.from({length:8},(_,i)=>{let b=document.createElement('button');b.onclick=()=>{playing=false;show(i)};q('nav').append(b);return b});
function schedule(){
 clearTimeout(timer);
 if(visible&&playing&&!document.hidden)timer=setTimeout(()=>show(step+1),step===1||step===6?6500:4500);
}
function show(i){
 step=Math.max(0,Math.min(7,i));
 if(step===7)playing=false;
 let country=sel.selectedIndex-1;
 const vals=country<0?[2,3,4,5].map(k=>Math.round(data.reduce((s,r)=>s+r[k],0)/1000)*1000):data[country].slice(2);
 let years=[tr('Origines','Origins','ראשית'),'1492','1948','1958','1968','1978','2024',tr('Mémoire','Memory','זיכרון')];
 markers.forEach((b,n)=>{b.textContent=years[n];b.setAttribute('aria-pressed',n===step)});
 imgs.forEach((img,n)=>img.classList.toggle('on',n===step||step===6&&n===0));
 film.classList.toggle('today',step===6);
 film.classList.toggle('end',step===7);
 const count=step>=2&&step<=5;
 q('em').textContent=step===0?tr('DEPUIS L’ANTIQUITÉ','SINCE ANTIQUITY','מימי קדם'):step===1?tr('MÉDITERRANÉE','MEDITERRANEAN','אגן הים התיכון'):step===7?'MIZRAHIM':years[step];
 q('h2').textContent=step===0?tr('2 000 ans','2,000 years','אלפיים שנה'):step===1?'1492':step===7?tr('Ils ont quitté leurs maisons.\nIls ont emporté leur mémoire.','They left their homes.\nThey took their memories with them.','הם עזבו את בתיהם.\nאת זיכרונותיהם לקחו איתם.'):step===6?'':'≈ '+vals[step-2].toLocaleString(lang?'en-US':'fr-FR');
 q('p').textContent=step===0?tr('Depuis plus de deux millénaires, des communautés juives vivent en Afrique du Nord et au Moyen-Orient.','Jewish communities have lived in North Africa and the Middle East for over two millennia.','קהילות יהודיות חיו בצפון אפריקה ובמזרח התיכון במשך יותר מאלפיים שנה.'):step===1?tr('Après leur expulsion d’Espagne, des familles juives rejoignent les communautés du Maghreb et de la Méditerranée orientale.','After their expulsion from Spain, Jewish families join communities in North Africa and the eastern Mediterranean.','לאחר גירוש ספרד הצטרפו משפחות יהודיות לקהילות במגרב ובמזרח הים התיכון.'):count?tr('Population juive estimée · ','Estimated Jewish population · ','אומדן האוכלוסייה היהודית · ')+sel.selectedOptions[0].textContent:'';
 q('.track').hidden=!count;
 q('i').style.width=count?(100*vals[step-2]/Math.max(...vals))+'%':'100%';
 q('small').textContent=step<6?(lang===2?heCredits[step]:credits[step][lang]):'';
 if(step===6){
  const pair=country===3||country===6;
  const estimate=[null,'≈ 100',null,'≈ 100',null,tr('≈ 2 100','≈ 2,100','≈ 2,100'),'≈ 100',tr('≈ 1 000','≈ 1,000','≈ 1,000'),null];
  q('em').textContent=tr('AUJOURD’HUI · ESTIMATION 2024','TODAY · 2024 ESTIMATE','כיום · אומדן לשנת 2024');
  q('h2').textContent=country<0?tr('< 4 000','< 4,000','פחות מ־4,000'):estimate[country]||tr('< 100','< 100','פחות מ־100');
  q('p').textContent=country<0?tr('Juifs dans les neuf pays, dont environ 2 100 au Maroc et 1 000 en Tunisie.','Jews in the nine countries, including about 2,100 in Morocco and 1,000 in Tunisia.','יהודים בתשע המדינות, מהם כ־2,100 במרוקו וכ־1,000 בתוניסיה.'):pair?tr('Syrie et Liban réunis. La source ne distingue pas les deux pays.','Syria and Lebanon combined. No separate figures are available.','סוריה ולבנון יחד. המקור אינו מפריד בין שתי המדינות.'):tr('Population juive estimée · ','Estimated Jewish population · ','אומדן האוכלוסייה היהודית · ')+sel.selectedOptions[0].textContent;
  q('small').textContent=tr('Bagdad · Famille Dangoor, photo d’archives','Baghdad · Dangoor family, archival photograph','בגדאד · משפחת דנגור, תצלום ארכיון');
 }
 if(!motion.matches)q('article').animate([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'none'}],{duration:750});
 prev.disabled=step===0;next.disabled=step===7;
 play.textContent=playing?tr('Pause','Pause','השהיה'):step===7?tr('Rejouer','Replay','הפעלה מחדש'):tr('Lecture','Play','הפעלה');
 schedule();
}
function translate(){
 lang=document.documentElement.lang==='he'?2:document.documentElement.lang==='en'?1:0;
 host.dir=lang===2?'rtl':'ltr';
 const old=sel.selectedIndex;
 sel.replaceChildren(...[tr('Les neuf pays','All nine countries','כל תשע המדינות'),...data.map((r,i)=>lang===2?heCountries[i]:r[lang])].map(t=>new Option(t)));
 sel.selectedIndex=Math.max(0,old);
 sel.setAttribute('aria-label',tr('Choix du pays','Select country','בחירת מדינה'));
 q('b').textContent=tr('Repères historiques','Historical timeline','ציוני דרך בהיסטוריה');
 q('nav').setAttribute('aria-label',tr('Étapes de la frise','Timeline chapters','תחנות בציר הזמן'));
 prev.textContent=tr('Précédent','Previous','הקודם');next.textContent=tr('Suivant','Next','הבא');
 q('summary').textContent=tr('Sources et méthode','Sources and method','מקורות ושיטת החישוב');
 q('details div').textContent=tr('Les chiffres indiquent les populations résidentes estimées, et non le nombre de départs. De 1948 à 1978, pour les neuf pays, nous avons additionné les lignes du tableau de la Jewish Virtual Library (Yémen et Aden réunis) et arrondi au millier. Les totaux imprimés dans ce tableau diffèrent de ces sommes. La barre compare les quatre estimations du territoire choisi à leur maximum. Les étapes ne sont pas espacées à l’échelle du temps. Les photos illustrent le récit et portent leurs propres dates.','Figures estimate resident populations, not departures. For 1948–1978, we summed the nine country rows of the Jewish Virtual Library table (Yemen and Aden combined) and rounded to the nearest thousand. The printed totals differ from these sums. Bars are relative to the highest of the four estimates for the selected area. Intervals are not to scale. Archival photographs are illustrative and dated separately.','המספרים הם אומדנים של מספר התושבים ולא של מספר העוזבים. לשנים 1948–1978 סיכמנו את שורות תשע המדינות בטבלת הספרייה היהודית הווירטואלית (תימן ועדן יחד) ועיגלנו לאלף הקרוב. הסכומים המודפסים בטבלה שונים מתוצאות החישוב. הפס משווה כל אחד מארבעת האומדנים באזור הנבחר לגבוה שבהם. המרווחים בין התחנות אינם משקפים את משך הזמן שחלף. התצלומים נועדו להמחשה ותאריכיהם מצוינים בנפרד.');
 q('details div').textContent+=tr(' Au 1ᵉʳ janvier 2024, le tableau 8.17 de Sergio DellaPergola indique environ 3 300 personnes pour le Maroc, la Tunisie, l’Égypte et le groupe Syrie–Liban. Les quatre autres pays ne sont pas détaillés, chacun étant sous le seuil de 100. Le total de moins de 4 000 est un ordre de grandeur déduit de ces estimations arrondies. Les méthodes diffèrent selon les sources.',' As of 1 January 2024, Sergio DellaPergola’s Table 8.17 reports about 3,300 people in Morocco, Tunisia, Egypt and Syria–Lebanon combined. The remaining four countries are each below the reporting threshold of 100. The figure of fewer than 4,000 is inferred from rounded estimates. The sources use different methods.',' נכון ל־1 בינואר 2024, לפי טבלה 8.17 של סרג׳ו דלה־פרגולה, חיו כ־3,300 יהודים במרוקו, בתוניסיה, במצרים ובסוריה ולבנון יחד. ארבע המדינות האחרות אינן מפורטות משום שבכל אחת מהן חיו פחות ממאה יהודים. הסך של פחות מ־4,000 הוא הערכה המבוססת על האומדנים המעוגלים. שיטות החישוב שונות בין המקורות.');
 show(step);
}
prev.onclick=()=>{playing=false;show(step-1)};
next.onclick=()=>{playing=false;show(step+1)};
play.onclick=()=>{playing=!playing;if(step===7)show(0);else{play.textContent=playing?tr('Pause','Pause','השהיה'):tr('Lecture','Play','הפעלה');schedule()}};
sel.onchange=()=>{playing=false;show(step<2||step===7?2:step)};
motion.onchange=()=>{playing=!motion.matches;show(step)};
document.addEventListener('visibilitychange',schedule);
new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
new IntersectionObserver(([entry])=>{visible=entry.intersectionRatio>=.38;schedule()},{threshold:[0,.38]}).observe(film);
translate();
})();
