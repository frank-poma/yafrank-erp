import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import {lockPin,matches,gate,valid} from '../app/api/erp/access.js'
const sql=new DatabaseSync(':memory:')
sql.exec('create table registro(id text primary key,version integer not null,data text not null)')
const db={prepare:q=>({bind:(...args)=>({first:()=>sql.prepare(q).get(...args),run:()=>({meta:sql.prepare(q).run(...args)})})})}
const key=crypto.randomUUID(),pin='813927'
const lock=await lockPin(key,pin)
assert.ok(!valid('124')&&!valid('xx1234')&&!valid('1234567'))
assert.ok(await matches(key,lock,pin))
assert.ok(!await matches(key,lock,'1111'))
const unlock=async (who,pin)=>gate(db,who,key,lock,{action:'unlock',pin})
const a=await unlock('owner',pin)
assert.ok(a.proof)
assert.equal((await gate(db,'owner',key,lock,null,a.proof)).allowed,true)
assert.equal((await gate(db,'owner',key,lock,null,'')).status,401)
assert.equal((await gate(db,'cook',key,lock,null,a.proof)).status,401)
assert.equal((await gate(db,'owner',key,await lockPin(key,'6341'),null,a.proof)).status,401)
await gate(db,'owner',key,lock,{action:'lock'},a.proof)
assert.equal((await gate(db,'owner',key,lock,null,a.proof)).status,401)
for(let i=0;i<5;i++)assert.equal((await unlock('owner','9999')).status,401)
assert.equal((await unlock('owner',pin)).status,429)
console.log('OK: PIN, identidad, bloqueo, rotación y límite de intentos')
