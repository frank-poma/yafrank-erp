import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {PDFDocument} from 'pdf-lib'
import {createReceipt} from '../app/receipt.js'
const fonts=['400Regular','700Bold'].map(k=>readFileSync('public/Inter_'+k+'.ttf'))
const o={id:18,at:Date.UTC(2026,11,23,19,38),table:4,paid:'Yape',items:[
 {name:'Ceviche clásico',q:2,price:3200},
 {name:'Arroz con mariscos',q:1,price:3500},
 {name:'Chicha morada',q:1,price:1200}]}
const example=await createReceipt(o,fonts)
const file=await PDFDocument.load(example.bytes)
assert.equal(file.getPageCount(),1)
assert.equal(Math.round(file.getPage(0).getWidth()*25.4/72),80)
assert.ok(example.pages[0].parts.some(p=>p.str==='S/ 111.00'))
const long=await createReceipt({...o,paid:'',channel:'Delivery',customer:'María del Carmen Núñez Peña',table:null,items:Array.from({length:100},(_,i)=>({name:'Chicharrón de pescado con yucas y salsa tártara '+i,q:99,price:99999999}))},fonts)
assert.ok(long.pages.length>1)
assert.ok(long.pages.every(p=>p.parts.some(s=>s.str==='Sin valor fiscal')&&p.parts.some(s=>s.kind==='logo')))
assert.equal(long.pages.flatMap(p=>p.parts).filter(s=>s.str==='Por cobrar').length,1)
if(process.env.PREVIEW_PDF){
 writeFileSync('/tmp/boleta-test.pdf',example.bytes)
 writeFileSync('/tmp/boleta-long.pdf',long.bytes)
}
console.log('OK: 80 mm, logo y aviso no fiscal, total, pago pendiente, 100 artículos y paginación')
