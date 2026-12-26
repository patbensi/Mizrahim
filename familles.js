(async()=>{
 const box=document.querySelector('#familles'),grid=box.querySelector('div'),dialog=box.querySelector('dialog')
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 for(const figure of box.querySelectorAll('#routes figure')){
 const img=figure.querySelector('img')
 figure.querySelector('button').onclick=()=>{
 const full=dialog.querySelector('img')
 full.src=img.src;full.alt=img.alt
 dialog.querySelector('p').replaceChildren(...figure.querySelector('figcaption').cloneNode(true).childNodes)
 dialog.showModal()
 }
 }
 try{
 const r=await fetch('familles.json',{cache:'no-store'})
 if(!r.ok)throw Error()
 for(const x of await r.json()){
 if(!/^famille-[a-f0-9]{64}\.jpg$/.test(x.src))continue
 const figure=document.createElement('figure'),button=document.createElement('button'),img=new Image(),caption=document.createElement('figcaption')
 img.loading="lazy";img.src=x.src;img.alt=x.caption||'Mizrahim';caption.textContent=x.caption
 if(x.familyName){
 const family=document.createElement('strong')
 family.dir='auto';family.style.cssText='display:block;margin-top:5px;color:#8d1b36'
 family.textContent=x.familyName;caption.append(family)
 }
 button.onclick=()=>{dialog.querySelector('img').alt=img.alt;dialog.querySelector('img').src=x.src;dialog.querySelector('p').replaceChildren(...caption.cloneNode(true).childNodes);dialog.showModal()}
 button.append(img);figure.append(button,caption);grid.append(figure)
 }
 document.querySelector('#empty').hidden=!!grid.children.length
 }catch{document.querySelector('#failed').hidden=false}
})()
