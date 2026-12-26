(async()=>{
 const box=document.querySelector('#familles'),grid=box.querySelector('div'),dialog=box.querySelector('dialog')
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
 try{
 const r=await fetch('familles.json',{cache:'no-store'})
 if(!r.ok)return
 for(const x of await r.json()){
 if(!/^famille-[a-f0-9]{64}\.jpg$/.test(x.src))continue
 const figure=document.createElement('figure'),button=document.createElement('button'),img=new Image(),caption=document.createElement('figcaption')
 img.src=x.src;img.alt=x.caption||'Mizrahim';caption.textContent=x.caption
 button.onclick=()=>{dialog.querySelector('img').src=x.src;dialog.querySelector('p').textContent=x.caption;dialog.showModal()}
 button.append(img);figure.append(button,caption);grid.append(figure)
 }
 if(grid.children.length){box.hidden=false;if(location.hash==='#familles')box.scrollIntoView()}
 }catch{}
})()
