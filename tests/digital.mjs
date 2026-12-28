import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {control} from '../app/api/control/service.js'
import {handle} from '../app/api/erp/service.js'
const sql=new DatabaseSync(':memory:')
sql.exec(readFileSync('drizzle/0000_sparkling_jetstream.sql','utf8'))
function prepare(q,...args){
 const s=sql.prepare(q)
 return {bind:(...v)=>prepare(q,...v),first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})}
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
import {handle as guest} from '../app/api/mesa/service.js'
import {requests} from '../app/digital.js'
import {summary,remaining,today} from '../app/model.js'
let root=await login(owner,env.YAF_INITIAL)
await staff(root,'changePin',{pin:'991293'})
root=await login(owner,'991293')
async function platform(proof,slug='',body,status=200){
 const r=await control(new Request('https://example.com/api/control?slug='+slug,{method:body?'POST':'GET',headers:{'x-yaf-pin-proof':proof,'content-type':'application/json'},body:JSON.stringify(body)}),env)
 const x=await r.json();assert.equal(r.status,status,x.error);return x
}
async function change(plan){
 const {shops}=await platform(root)
 return platform(root,'yafrank',{...shops[0],plan,action:'update'})
}

async function staff(proof,action,props={},expected=200){
 const before=await api(null,proof)
 return api(null,proof,{action,version:before.version,...props},expected)
}
const keys=[root]
for(const role of [1,2,3]){
 const email='member'+role+'@example.com',pin='2387'
 await staff(root,'user',{role,name:'Empleado',email,pin})
 keys.push(await login({email},pin))
}
const [,mesero,cocina,driver]=keys
const config=await staff(root,'codes')
const table=config.meta.digital.codes[0]
const visitor=crypto.randomUUID()
async function call(body,expected=200,code=table,id=visitor){
 const r=await guest(new Request('https://example.com/api/mesa',{method:body?'POST':'GET',headers:{'x-guest':id,'x-table':code,'content-type':'application/json'},body:JSON.stringify(body)}),!!body,env)
 const x=await r.json()
 assert.equal(r.status,expected,JSON.stringify(body)+' '+x.error)
 return x
}
const service={action:'service',kind:requests[0]}
await call(service,400,'1')
await call(service)
await call(service,400)
const id=(await api(null,mesero)).meta.digital.inbox[0].id
for(const key of [root,cocina,driver]){
 const x=await api(null,key)
 assert.ok(!JSON.stringify(x).includes(id))
 assert.ok(!x.meta.web)
 await staff(key,'respond',{id,view:1},403)
}
await staff(mesero,'respond',{id})
assert.equal((await call()).mine[0].state,'Atendido')
assert.deepEqual((await call(undefined,200,table,crypto.randomUUID())).mine,[])
await call({action:'join',birth:'2002-05-01'})
const order={action:'send',items:[{id:0,price:1200,q:2}],expected:2400,note:''}
await call({...order,expected:1},400)
const ticket=(await call(order)).mine[0]
assert.ok(!(await api(null,cocina)).day.orders.some(o=>o.webId===ticket.id))
const accepted=await staff(mesero,'respond',{id:ticket.id})
const o=accepted.day.orders[0]
assert.equal(o.table,1)
await staff(mesero,'respond',{id:ticket.id},400)
await staff(cocina,'status',{id:o.id,status:1})
assert.equal((await call()).mine[0].status,1)
const ask=(await call({action:'service',kind:requests[3],method:'Yape',tip:50,id:ticket.id,concept:'uno',amount:1200})).mine[0]
await staff(root,'respond',{id:ask.id,view:1},403)
const pay={id:o.id,requestId:ask.id,method:'Yape',ref:'test',amount:1250,partial:true,tip:50}
await staff(mesero,'pay',pay,400)
let paid=await staff(mesero,'pay',{...pay,verified:true})
assert.equal(remaining(paid.day.orders[0]),1200)
assert.equal((await call()).mine[0].state,'Atendido')
delete pay.requestId
assert.equal((await call()).mine[1].balance,1200)
await staff(mesero,'pay',{...pay,method:'Efectivo',amount:1201,tip:0},400)
paid=await staff(mesero,'pay',{...pay,method:'Efectivo',amount:1200,tip:0})
assert.equal(paid.day.orders[0].paid,'Mixto')
const sums=summary({...paid.day,orders:[paid.day.orders[0]],moves:[],amount:0})
assert.deepEqual(sums.payments,[1200,1250]);assert.equal(sums.pending,0)
assert.equal((await call()).club.points,24)
const review={action:'review',id:ticket.id,comment:'Bien',scores:[4,5,4,5,4]}
await call(review);await call(review,400)
assert.equal((await api(null,root)).meta.digital.reviews.length,1)
await staff(root,'refund',{id:o.id,reason:'test'})
assert.equal((await call()).club.points,0)
await staff(root,'delete',{id:o.id,reason:'test'})
await staff(root,'plans',{plan:'Basic'},403)
await platform(mesero,'',undefined,403)
await change('Basic')
await staff(root,'start',{})
await change('Basic')
await call(service,400);await call(order,400)
await change('Plus')
const contact={customer:'QA',phone:'999000999'}
const day=new Date(Date.parse(today())+(new Date(today()).getUTCDay()===0?8:7)*86400000).toISOString().slice(0,10)
const reservation={action:'reserve',...contact,day,time:'13:00',people:2,note:''}
await call(reservation,400)
await change('Premium')
await staff(root,'open',{amount:5000})
await staff(root,'plans',{plan:'Premium',settings:{...config.meta.digital.settings,zones:[{name:'Zona A',fee:500}]}})
const booked=await call(reservation)
await staff(root,'booking',{state:'Confirmada',id:booked.bookings[0].id})
assert.equal((await call()).bookings[0].state,'Confirmada')
const remote=await call({...order,...contact,channel:'Delivery',zone:'Zona A',address:'QA',expected:2900,method:'Efectivo'},200,'',crypto.randomUUID())
const delivery=(await staff(mesero,'respond',{id:remote.mine[0].id})).day.orders[0]
assert.equal(remaining(delivery),2900)
await staff(root,'assign',{id:delivery.id,driver:'member3@example.com'})
assert.equal((await api(null,driver)).day.orders.length,1)
for(const status of [1,2])await staff(cocina,'status',{id:delivery.id,status})
for(let k=0;k<2;k++)await staff(driver,'route',{id:delivery.id})
assert.equal((await api(null,driver)).day.orders.length,0)
await staff(root,'codes',{table:1})
await call(service,400)
console.log('OK permisos, QR, cocina, abonos mixtos, Club, encuestas, planes, reservas y reparto')
