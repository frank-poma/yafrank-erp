import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {control,image} from '../app/api/control/service.js'
import {handle as erp} from '../app/api/erp/service.js'
import {handle as guest} from '../app/api/mesa/service.js'
import {originalBrand} from '../app/brand.js'
import {createReceipt} from '../app/receipt.js'
const sql=new DatabaseSync(':memory:')
sql.exec(readFileSync('drizzle/0000_sparkling_jetstream.sql','utf8'))
function prepare(q,...args){
 const s=sql.prepare(q)
 return {bind:(...v)=>prepare(q,...v),first:()=>s.get(...args),all:()=>({results:s.all(...args)}),run:()=>({meta:s.run(...args)})}
}
const files=new Map()
const env={DB:{prepare,batch:a=>a.map(x=>x.run())},YAF_ADMIN:'test@example.com',YAF_KEY:crypto.randomUUID(),YAF_INITIAL:'3184',BUCKET:{
 put:(key,body,opts)=>files.set(key,{body,...opts,arrayBuffer:()=>body.buffer}),get:key=>files.get(key)}}
async function api(fn,slug,proof,body,status=200,extra=''){
 const req=new Request('https://example.com/api/?slug='+slug+extra,{method:body?'POST':'GET',headers:{'x-yaf-pin-proof':proof,'x-local':slug,'content-type':'application/json','x-guest':visitor},body:body instanceof Uint8Array?body:body?JSON.stringify(body):undefined})
 const r=fn===control?await control(req,env):await fn(req,!!body,env)
 const data=await r.json()
 assert.equal(r.status,status,slug+' '+JSON.stringify(data.error))
 return data
}
const visitor=crypto.randomUUID()
const login=async(slug,pin,status=200)=>(await api(erp,slug,'',{action:'unlock',email:env.YAF_ADMIN,pin},status)).proof
async function write(slug,proof,action,p,status=200){
 const {version}=await api(erp,slug,proof)
 return api(erp,slug,proof,{action,...p,version},status)
}
const temp=await login('yafrank',env.YAF_INITIAL)
await api(control,'',temp,null,403)
await write('yafrank',temp,'changePin',{pin:'762911'})
const root=await login('yafrank','762911')
await api(control,'',temp,null,401)
const create={...originalBrand,action:'create',email:env.YAF_ADMIN,pin:'789152',name:'Café Lima',plan:'Basic',color:'#ffaa55',phone:'999222888'}
const {shop}=await api(control,'cafe-lima',root,create)
assert.equal(shop.plan,'Basic')
assert.equal(shop.custom,true)
assert.ok(!('pin' in shop))
await api(control,'cafe-lima',root,create,409)
await api(control,'cafe-sur',root,{...create,name:'Café Sur',plan:'Premium',schedule:{first:19,last:21,days:[0,1,2,3,4,5,6]}})
const a=await login('cafe-lima',create.pin),b=await login('cafe-sur',create.pin)
assert.ok(a&&b)
await api(erp,'cafe-lima',b,null,401)
await api(erp,'cafe-sur',a,null,401)
await api(erp,'yafrank',a,null,401)
await api(control,'',a,null,401)
await api(control,'',b,null,401)
await api(guest,'xxxx','',null,404)
await api(erp,'cafe-lima',a,null,404,'&yape')
assert.deepEqual((await api(guest,'cafe-lima','')).menu,[])
await write('cafe-lima',a,'plans',{plan:'Premium'},403)
await write('cafe-lima',a,'codes',{},400)
const update={...shop,action:'update',plan:'Plus'}
await api(control,'cafe-lima',root,{...update,plan:'invalid'},400)
const {shop:second}=await api(control,'cafe-lima',root,update)
await api(control,'cafe-lima',root,update,409)
await write('cafe-lima',a,'codes',{})
for(const [s,token,item] of [['cafe-lima',a,'Té'],['cafe-sur',b,'Leche']]){
 const owner=await api(erp,s,token)
 assert.ok(!owner.superadmin)
 assert.ok(!owner.meta.demo)
 await write(s,token,'menu',{name:item,category:'Bebidas',price:600,active:true})
 await write(s,token,'open',{amount:10000})
 await write(s,token,'order',{note:'',channel:'Salón',table:1,items:[{id:0,q:1}]})
}
for(const [s,token,item] of [['cafe-lima',a,'Té'],['cafe-sur',b,'Leche']]){
 const owner=await api(erp,s,token)
 assert.equal(owner.day.orders.length,1)
 assert.equal(owner.day.orders[0].items[0].name,item)
 assert.deepEqual((await api(guest,s,'')).menu.map(x=>x.name),[item])
}
assert.equal((await api(guest,'yafrank','')).menu[0].name,'Ceviche')
const png=new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+kv1sAAAAASUVORK5CYII=','base64'))
await api(control,'cafe-lima',a,png,401,'&upload=logo')
const logo=(await api(control,'cafe-lima',root,png,200,'&upload=logo')).value
const yape=(await api(control,'cafe-lima',root,png,200,'&upload=yape')).value
assert.equal((await image(new Request('https://example.com'+logo),env)).status,200)
assert.equal((await image(new Request('https://example.com/api/imagen?id='+yape),env)).status,404)
await api(control,'cafe-lima',root,{...second,action:'update',logo,yape})
assert.match((await api(erp,'cafe-lima',a,null,200,'&yape')).qr,/^data:image\/png;base64/)
await api(control,'cafe-sur',root,{...update,revision:1,logo},400)
const list=(await api(control,'',root)).shops
assert.equal(list.length,3)
assert.equal(list.find(r=>r.slug==='cafe-lima').logo,logo)
assert.ok(!JSON.stringify(list).includes('primaryLock'))
const fonts=['400Regular','700Bold'].map(k=>readFileSync('public/Inter_'+k+'.ttf'))
const ticket=await createReceipt((await api(erp,'cafe-lima',a)).day.orders[0],fonts,{...second,logo},png)
assert.ok(ticket.pages[0].parts.some(p=>p.str==='Café Lima'))
assert.ok(ticket.pages[0].parts.some(p=>p.kind==='image'))
console.log('OK: permisos, planes, aislamiento de correos, sesiones, carta, caja, fotos, Yape y PDF de tres restaurantes.')
const then=new Date(Date.now()+3*86400000).toISOString().slice(0,10)
assert.deepEqual((await api(guest,'cafe-sur','',null,200,'&date='+then)).times,['19:00','20:00','21:00'])
await api(control,'cafe-lima',root,{...second,revision:3,action:'update',plan:'Basic'},400)
console.log('OK: horarios por local y protección de caja abierta.')
