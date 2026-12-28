import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {handle} from '../app/api/erp/service.js'
const sql=new DatabaseSync(':memory:')
sql.exec(readFileSync('drizzle/0000_sparkling_jetstream.sql','utf8'))
function prepare(q,...args){
 const s=sql.prepare(q)
 return {bind:(...v)=>prepare(q,...v),first:()=>s.get(...args),run:()=>({meta:s.run(...args)})}
}
const env={DB:{prepare,batch:a=>a.map(x=>x.run())},YAF_ADMIN:'admin@example.com',YAF_KEY:crypto.randomUUID(),YAF_INITIAL:'3184'}
const owner={email:'Admin@Example.com'}
const cook={userId:'staff',email:'staff@example.com'}
const api=async(user,proof='',body,status=200,path='')=>{
 const request=new Request('https://example.com/api/erp'+path,{headers:{'Content-Type':'application/json','x-yaf-pin-proof':proof},method:body?'POST':'GET',body:JSON.stringify(body?.action==='unlock'?{...body,email:user.email}:body)})
 const r=await handle(request,!!body,env)
 assert.equal(r.status,status)
 return r.json()
}
async function login(user,pin){
 const {proof}=await api(user,'',{action:'unlock',pin})
 assert.ok(proof)
 return proof
}
await api(null,'',undefined,401)
await api(owner,'',undefined,401,'?profile=1')
const wrong=await api(cook,'',{action:'unlock',pin:'2105'},401)
assert.deepEqual(await api(owner,'',{action:'unlock',pin:'1099'},401),wrong)
assert.equal(sql.prepare("select count(*) as n from registro where id='config'").get().n,0)
await api(owner,'',undefined,401)
await api(cook,'',undefined,401)
const token=await login(owner,env.YAF_INITIAL)
await api(null,'',undefined,401,'?yape=1')
await api(owner,token,undefined,503,'?yape=1')
for(let j=0;j<5;j++)env['YAF_QR_'+j]='ABCD'
const qr=await api(owner,token,undefined,200,'?yape=1')
assert.equal(qr.qr,'data:image/png;base64,'+'ABCD'.repeat(5))
const base=await api(owner,token)
assert.equal(base.role,0)
assert.ok(base.temporary)
const create={action:'user',email:'STAFF@example.com ',name:'Prueba',role:2,pin:'0415',version:base.version}
const admin=await api(owner,token,create)
assert.equal(admin.meta.users[0].ready,true)
assert.ok(!JSON.stringify(admin).includes('"hash"'))
await api(owner,token,{...create,version:admin.version},400)
const k=await login(cook,create.pin)
await api(owner,k.replace('staff%40','admin%40'),undefined,401)
await api(cook,k,undefined,403,'?yape=1')
const data=await api(cook,k)
assert.equal(data.role,2)
assert.ok(!data.meta.users&&!data.meta.days&&!data.day.orders[0].items[0].price)
await api(cook,k,{...create,version:data.version,role:0},403)
await api(cook,k,{action:'changePin',pin:'87531',version:data.version})
await api(cook,k,undefined,401)
const fresh=await login(cook,'87531')
assert.equal((await api(cook,fresh)).temporary,false)
const update=await api(owner,token,{...create,edit:true,pin:'',role:1,version:(await api(owner,token)).version})
assert.equal((await api(cook,fresh)).role,1)
assert.deepEqual(await api(cook,fresh,undefined,200,'?yape=1'),qr)
const reset=await api(owner,token,{...create,edit:true,pin:'7190',version:update.version})
await api(cook,fresh,undefined,401)
const after=await login(cook,'7190')
const removed=await api(owner,token,{action:'user',remove:true,email:cook.email,version:reset.version})
await api(cook,after,undefined,401)
await api(owner,token,{action:'changePin',pin:'9134',version:removed.version})
await api(owner,token,undefined,401)
assert.equal((await api(owner,await login(owner,'9134'))).temporary,false)
console.log('OK: perfil, alta, duplicado, acceso por rol, cambio de PIN, reinicio y retiro')
