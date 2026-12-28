// PIN attempts and session proofs are scoped to the normalized employee address.
const encode = value=>new TextEncoder().encode(value)
const key = secret=>crypto.subtle.importKey('raw',encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
const hex = bytes=>Array.from(new Uint8Array(bytes),x=>x.toString(16).padStart(2,'0')).join('')
const bytes = h=>Uint8Array.from(h.match(/../g)||[],x=>parseInt(x,16))
const payload=(salt,pin)=>encode(JSON.stringify(['yafrank-pin-v1',salt,pin]))
export const valid = pin => typeof pin==='string'&&/^\d{4,6}$/.test(pin)
export async function lockPin(secret,pin,salt=crypto.randomUUID()){
 if(!valid(pin))throw Error('El PIN debe tener de 4 a 6 dígitos.')
 return {salt,hash:hex(await crypto.subtle.sign('HMAC',await key(secret),payload(salt,pin)))}
}
export async function matches(secret,lock,pin){
 return valid(pin)&&crypto.subtle.verify('HMAC',await key(secret),bytes(lock.hash),payload(lock.salt,pin))
}
export async function digest(value){return hex(await crypto.subtle.digest('SHA-256',encode(value)))}
export async function gate(db,identity,secret,lock,p,proof){
 const id='unlock:'+await digest(JSON.stringify([identity,lock.salt]))
 const now=Date.now()
 const raw=await db.prepare('SELECT data,version FROM registro WHERE id=?').bind(id).first()
 const a=raw?JSON.parse(raw.data):{tries:0}
 if(p?.action==='unlock'){
   if(a.until>now)return {error:'Demasiados intentos. Espera unos minutos antes de volver a entrar.',status:429}
   if(a.until){a.tries=0;a.until=0}
   const ok=await matches(secret,lock,p.pin)
   const code=ok?crypto.randomUUID():null
   if(ok){a.tries=0;a.proofs=[...(a.proofs||[]).filter(x=>x.exp>now).slice(-7),{exp:now+8*3600000,id:await digest(code)}]}
   else if(++a.tries>=5)a.until=now+600000
   const r=await db.prepare('INSERT INTO registro(id,version,data) VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET version=version+1,data=excluded.data WHERE version=?').bind(id,JSON.stringify(a),raw?.version||0).run()
   if(!r.meta.changes)return {error:'Vuelve a intentar el ingreso.',status:409}
   if(!ok)return {error:a.until?'Demasiados intentos. Intenta en 10 minutos.':'PIN incorrecto.',status:401}
   return {proof:code}
 }
 const hash=await digest(proof||'')
 if(!proof||!a.proofs?.some(x=>x.exp>now&&x.id===hash))return {error:'Vuelve a ingresar tu PIN.',status:401}
 if(p?.action==='lock'){
   a.proofs=a.proofs.filter(x=>x.id!==hash)
   const update=await db.prepare('UPDATE registro SET version=version+1,data=? WHERE id=? AND version=?').bind(JSON.stringify(a),id,raw.version).run()
   if(!update.meta.changes)return gate(db,identity,secret,lock,p,proof)
   return {locked:true}
 }
 return {allowed:true}
}
