// Le classeur est créé dans le navigateur, uniquement à la demande.
import './exceljs-4.4.0.min.js'

const wine='FF72162C',cream='FFFAF4EB',white='FFFFFFFF'
const background=argb=>({type:'pattern',pattern:'solid',fgColor:{argb}})
const asText=value=>String(value??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'')
function sheet(book,name,widths,title,landscape=false){
 const ws=book.addWorksheet(name,{
  views:[{state:'frozen',ySplit:landscape?3:2,showGridLines:false}],
  pageSetup:{paperSize:9,orientation:landscape?'landscape':'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,printTitlesRow:landscape?'1:3':'1:2'}
 })
 ws.columns=widths.map(width=>({width}))
 function band(label,main=false){
  const row=ws.addRow([asText(label)])
  ws.mergeCells(row.number,1,row.number,widths.length)
  const cell=row.getCell(1)
  cell.fill=background(main?wine:'FFECDCCB')
  cell.font={name:'Georgia',bold:true,color:{argb:main?white:wine},size:main?15:11}
  cell.alignment={vertical:'middle',indent:1,wrapText:true}
  row.height=main?36:24
 }
 function line(values,heading=false){
  // Les saisies restent du texte, y compris les numéros et les chaînes commençant par "=".
  const row=ws.addRow(values.map(asText))
  let lines=1
  row.eachCell({includeEmpty:true},(cell,i)=>{
   cell.fill=background(heading?wine:row.number%2?cream:white)
   cell.font={name:'Calibri',size:11,bold:heading||(!landscape&&i===1),color:{argb:heading?white:'FF33252A'}}
   cell.alignment={vertical:'top',wrapText:true}
   lines=Math.max(lines,cell.value.split('\n').reduce((n,t)=>n+Math.max(1,Math.ceil(t.length/(widths[i-1]*.8))),0))
  })
  row.height=Math.min(405,lines*16+9)
  return row
 }
 band('MIZRAHIM   ·   '+title,true)
 band('Confidentiel   ·   '+new Date().toLocaleDateString('fr-FR'))
 return {ws,band,line}
}

function listSheet(book,rows,fullName){
 const {ws,line}=sheet(book,'Liste des témoins',[17,18,17,18,20,23,22,34,20,40],'Liste des témoins ('+rows.length+')',true)
 line(['Reçu le','Nom','Prénom','Origine / exil','Résidence','Personne à contacter','Téléphone','E-mail','Statut','Prochaine action'],true)
 for(const {data:d,status,next,date} of rows){
  const contact=d.temoin_est_contact==='oui'?fullName(d):[d.prenom_contact,d.nom_contact].filter(Boolean).join(' ')
  const row=line(['',d.nom_temoin,d.prenom_temoin,d.pays_exil,d.residence_actuelle,contact,d.telephone_contact||d.telephone_temoin,d.email_contact||d.email_temoin,status,next])
  const received=new Date(date)
  if(!isNaN(received)){
   const cell=row.getCell(1)
   cell.value=new Date(Date.UTC(received.getFullYear(),received.getMonth(),received.getDate()))
   cell.numFmt='dd/mm/yyyy'
  }
 }
 ws.autoFilter='A3:J'+ws.rowCount
}

function detailSheet(book,row,index,{fullName,witnessDetails,entries}){
 const name=fullName(row.data)
 const tab=(String(index+1)+' - '+name.replace(/[\\/?*\[\]:']/g,' ')).slice(0,31).trim()
 const {ws,band,line}=sheet(book,tab,[24,20,57],name)
 function field(label,value){
  const r=line([label,value||'—',''])
  ws.mergeCells(r.number,2,r.number,3)
  r.height=Math.min(405,9+16*Math.max(Math.ceil(label.length/18),asText(value).split('\n').reduce((n,t)=>n+Math.max(1,Math.ceil(t.length/60)),0)))
 }
 field('Statut',row.status)
 field('Prochaine action',row.next)
 witnessDetails(row,(title,fields)=>{
  band(title)
  for(const [label,value] of Object.entries(fields))field(label,value)
 })
 const comments=entries(row).reverse()
 band('Historique des commentaires ('+comments.length+')')
 if(!comments.length){field('Commentaires','Aucun commentaire');return}
 line(['Date et heure','Auteur','Commentaire'],true)
 for(const item of comments){
  const r=line(['Date inconnue',item.author||'—',item.text])
  const time=new Date(item.at)
  if(item.at&&!isNaN(time)){
   r.getCell(1).value=new Date(time.getTime()-time.getTimezoneOffset()*60000)
   r.getCell(1).numFmt='dd/mm/yyyy hh:mm'
  }
 }
}

export async function downloadWorkbook(rows,summary,helpers){
 const book=new window.ExcelJS.Workbook()
 book.creator='MIZRAHIM'
 if(summary)listSheet(book,rows,helpers.fullName)
 else rows.forEach((row,i)=>detailSheet(book,row,i,helpers))
 const bytes=await book.xlsx.writeBuffer()
 const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))
 const a=document.createElement('a')
 a.href=url
 const type=summary?'liste-temoins':rows.length===1?'fiche-temoin':'fiches-temoins'
 a.download='MIZRAHIM-'+type+'-'+new Date().toLocaleDateString('sv-SE')+'.xlsx'
 document.body.append(a)
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
