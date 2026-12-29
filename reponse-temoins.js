function witnessReply(lang,firstName){
 const name=/^[\p{L}\p{M} ’'‑-]{1,60}$/u.test(firstName)?firstName.trim().replace(/\s+/g,' '):''
 const messages={
  fr:['MIZRAHIM – Merci pour votre réponse',
   name?'Bonjour '+name+',':'Bonjour,',
   'Nous avons bien reçu votre réponse à notre appel à témoins. Merci de la confiance que vous nous accordez.',
   'Chaque récit nous aide à transmettre aux générations futures la mémoire de l’exil des Juifs des pays arabo-musulmans.',
   'Un membre de notre équipe prendra prochainement contact avec vous pour échanger sur votre proposition. Si vous souhaitez ajouter un détail ou nous poser une question, vous pouvez répondre directement à ce message.',
   'Bien chaleureusement,\nL’équipe MIZRAHIM'],
  en:['MIZRAHIM – Thank you for getting in touch',
   name?'Dear '+name+',':'Hello,',
   'We’ve received your response to our call for testimonies. Thank you for placing your trust in us.',
   'Each story helps us pass on the memory of the Jewish exodus from Arab and Muslim countries to future generations.',
   'A member of our team will be in touch soon to discuss your submission. If you’d like to add anything or ask us a question, simply reply to this email.',
   'Warm regards,\nThe MIZRAHIM team'],
  he:['מזרחים – תודה על פנייתך',
   name?'שלום '+name+',':'שלום,',
   'קיבלנו את פנייתך בעקבות הקריאה שלנו למסירת עדויות. תודה על האמון שנתת בנו.',
   'כל סיפור אישי עוזר לנו להעביר לדורות הבאים את זיכרון עקירתם של יהודי ארצות ערב והאסלאם.',
   'ניצור איתך קשר בקרוב כדי לשוחח על פנייתך. אם ברצונך להוסיף פרטים או לשאול שאלה, אפשר להשיב ישירות להודעה זו.',
   'בברכה חמה,\nצוות מזרחים | MIZRAHIM']
 }
 const [subject,...parts]=messages[lang]
 return {subject,text:parts.join('\n\n')+'\ncontact@mizrahim.org\nhttps://www.mizrahim.org/?lang='+lang}
}
function witnessDraft(lang,name,email){
 if(email&&!/^[a-zA-Z0-9._%+'-]+@[a-zA-Z0-9.-]+$/.test(email))throw Error('Adresse incorrecte')
 const {subject,text}=witnessReply(lang,name)
 const encode=s=>btoa(Array.from(new TextEncoder().encode(s),x=>String.fromCharCode(x)).join(''))
 const words=subject.match(/.{1,14}/gu).map(s=>'=?UTF-8?B?'+encode(s)+'?=').join('\r\n ')
 return ['From: MIZRAHIM <contact@mizrahim.org>','Reply-To: contact@mizrahim.org','To: '+email,'Subject: '+words,'X-Unsent: 1','MIME-Version: 1.0','Content-Language: '+lang,'Content-Type: text/plain; charset=UTF-8','Content-Transfer-Encoding: base64','',encode(text.replaceAll('\n','\r\n')).match(/.{1,76}/g).join('\r\n'),''].join('\r\n')
}

if(typeof module!=='undefined')module.exports={witnessReply}
