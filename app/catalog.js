export const dishes = [
  ['Ceviche',1200,'Ceviches','Pescado al limón con cebolla roja, choclo y camote.'],
  ['Ceviche mixto',1800,'Ceviches','Pescado y mariscos al limón con cebolla roja, choclo y camote.'],
  ['Dúo marino',1500,'Combinados','Ceviche y chicharrón de pescado en un solo plato.'],
  ['Causa de pescado',1200,'Causas','Capas de papa amarilla con relleno de pescado.'],
  ['Causa de langostinos',1800,'Causas','Papa amarilla rellena y coronada con langostinos.'],
  ['Causa acevichada',2000,'Causas','Causa de papa amarilla con ceviche de pescado.'],
  ['Trío marino',2000,'Combinados','Ceviche, chicharrón de pescado y causa.'],
  ['Chicharrón de pescado',1500,'Calientes','Trozos de pescado crujiente con papas fritas y salsa criolla.'],
  ['Sudado de pescado',2000,'Calientes','Pescado guisado en su jugo con tomate y cebolla.']
].map(([name,price,type,detail],id)=>({id,name,price,type,detail,src:'/mar/plato-'+id+'.webp'}))
export const categories = ['Todos','Ceviches','Causas','Combinados','Calientes']
export const soles = value => 'S/ '+(value/100).toFixed(2)
export function quantity(n){return Number.isInteger(n)? Math.min(99,Math.max(0,n)):0}
export function basket(qty,list=dishes){
  const lines=list.map(d=>({...d,q:Math.min(d.left??99,quantity(qty?.[d.id]))})).filter(d=>d.q)
  return {lines,count:lines.reduce((n,d)=>n+d.q,0),total:lines.reduce((n,d)=>n+d.q*d.price,0)}
}
export const whatsapp = (text,phone='940310547') => 'https://wa.me/51'+phone+'?text='+encodeURIComponent(text)
export function orderLink(cart,note,brand){
  if(!cart.count)return null
  return whatsapp(['¡Hola, '+(brand?.name||'YAFRANK')+'! Quisiera hacer este pedido:',...cart.lines.map(d=>d.q+' × '+d.name+' — '+soles(d.q*d.price)), 'Total de platos: '+soles(cart.total),note.trim()?'Nota: '+note.trim():'','¿Me confirman la disponibilidad y cómo recibirlo?'].filter(Boolean).join('\n'),brand?.phone)
}
