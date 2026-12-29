{
 const form=document.querySelector('.witness-form'),done=document.querySelector('#confirmation'),error=document.querySelector('#witness-error')
 function confirmSubmission(){
  form.hidden=true;form.style.display='none';done.hidden=false;done.tabIndex=-1;done.focus()
 }
 if(new URLSearchParams(location.search).get('envoye')==='1')confirmSubmission()
 form.onsubmit=async e=>{
  e.preventDefault()
  const button=form.querySelector('button[type=submit]')
  if(button.disabled)return
  button.disabled=true;error.hidden=true
  try{
   const data=Object.fromEntries(new FormData(form))
   data.langue_formulaire=document.documentElement.lang
   data.temoin_est_contact=form.elements.temoin_est_contact.value
   const response=await fetch(form.action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
   if(response.status!==204)throw Error()
   form.reset();confirmSubmission()
  }catch{error.hidden=false;button.disabled=false}
 }
}
