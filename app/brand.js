export const originalBrand={slug:'yafrank',name:'YAFRANK',type:'Cevichería',headline:'Sabores del mar en tu mesa',address:'Av. María Parado de Bellido 380, Comas, Lima',phone:'940310547',hours:'Lunes a sábado · 10 am a 5 pm',color:'#006861',accent:'#ffcf52',logo:'',cover:'',photo1:'',photo2:'',photo3:'',custom:false}
export const pathFor=s=>s==='yafrank'?'':'/r/'+s
export const slugOK=s=>typeof s==='string'&&/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s)&&s.length>=3&&s.length<=45
export const scope=s=>s==='yafrank'?'':'shop:'+s+':'
export const configId=s=>scope(s)+'config'
export function theme(b){
 const rgb=b.color.slice(1).match(/../g).map(c=>parseInt(c,16))
 const main='rgb('+rgb.map(n=>Math.round(n*.49)).join(',')+')'
 const weight=(c)=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255).reduce((v,x,i)=>v+[.2126,.7152,.0722][i]*(x<.04045?x/12.92:((x+.055)/1.055)**2.4),0)
 return {'--primary':b.color,'--deep':main,'--button':weight(b.color)>.18?main:b.color,'--highlight':b.accent,'--onhi':weight(b.accent)>.18?'#101010':'white'}
}
export const features=['Página, WhatsApp, carta, caja, cocina, inventario, equipo y reportes.','Todo Basic más QR por mesa, avisos al mesero, seguimiento, abonos y propinas.','Todo Plus más delivery, recojo, reservas, club, encuestas y promociones.']
