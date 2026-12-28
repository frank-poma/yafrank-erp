import assert from 'node:assert/strict'
import {aggregate,portions,hours,datesFor} from '../app/report.js'
import {summary,day} from '../app/model.js'
const d=day('2026-11-08',13000)
const fake=(price,paid)=>({items:[{price,q:1}],paid,at:Date.UTC(2026,10,9,2,15)})
d.orders=[...Array.from({length:43},()=>fake(2400,'Yape')),fake(1150,'Efectivo'),fake(17500,''),{...fake(6500,'Plin'),deleted:true}]
d.moves=[{amount:300,type:'Gasto'},{amount:2700,type:'Compra'},{amount:13200,type:'Ingreso'},{amount:600,type:'Retiro'}]
const x=summary(d),r=aggregate([x])
assert.deepEqual(r,{gross:121850,collected:104350,pending:17500,ticket:2708,net:101350,qty:45,costs:3000,payments:[1150,103200],difference:0})
assert.equal(x.expected[0],23750)
assert.equal(hours(d.orders)[21].gross,r.gross)
const b=day('2026-11-07',0);b.orders=[fake(7600,'Plin')]
assert.deepEqual(aggregate([summary(b),x]).payments,[1150,103200,7600])
assert.equal(aggregate([summary(b),x]).gross,129450)
assert.equal(aggregate([summary(b),x]).ticket,2814)
assert.equal(aggregate([]).ticket,0)
assert.deepEqual(portions([0,0,0]),[0,0,0])
assert.deepEqual(portions([1,1,1]),[33.4,33.3,33.3])
assert.equal(datesFor('2026-11-08',null,'14')[0],'2026-10-26')
assert.equal(datesFor(null,'2028-02','month').length,29)
console.log('OK: 45 pedidos, promedio, pagos, centavos, anulaciones, caja, acumulado, fechas y jornada vacía')
