const countries=['TN','SY','MA','LB','LY','IQ','DZ','YE','EG','IL','ZZ']
module.exports=function photoCountry(country,name){
 if(!countries.includes(country))return null
 if(country!=='ZZ')return {country,countryName:''}
 if(typeof name!=='string'||name.length>80||!/^(?=.*\p{L})[\p{L}\p{M} .’'(),ʻʼ‐‑–-]+$/u.test(name.trim()))return null
 return {country,countryName:name.trim().replace(/\s+/g,' ')}
}
