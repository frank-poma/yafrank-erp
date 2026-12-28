import assert from 'node:assert/strict';
import { apply } from '../app/logic.js';
import { initial, example, total, summary, today } from '../app/model.js';
const m = initial('admin');
let d = example(m);
const run = (action, params = {}, role = 0) => d = apply(m, d, {
  action,
  ...params
}, role, 'Prueba');
const deny = (...args) => assert.throws(() => run(...args));
deny('close', {
  counts: [0, 0, 0],
  note: ''
});
deny('start', {}, 1);
run('start');
assert.equal(d, null);
assert.deepEqual(m.days, {});
const order = {
  items: [{
    id: 0,
    q: 2,
    price: 10
  }],
  table: 2,
  note: 'Sin ají'
};
deny('order', order, 1);
deny('open', {
  amount: 20000
}, 2);
run('open', {
  amount: 20000
});
deny('open', {
  amount: 1
});
deny('order', order, 2);
run('order', order, 1);
assert.equal(total(d.orders[0]), 6400);
deny('status', {
  id: 1,
  status: 1
}, 1);
deny('pay', {
  id: 1,
  method: 'Plin',
  ref: ''
}, 2);
run('order', {
  ...order,
  id: 1,
  table: 3
}, 1);
assert.equal(d.orders[0].table, 3);
run('delete', {
  id: 1,
  reason: 'Duplicado'
}, 1);
assert.equal(summary(d).pending, 0);
for (const [index, method] of ['Yape', 'Efectivo', 'Yape'].entries()) {
  const id = index + 2;
  run('order', order, 1);
  deny('status', {
    id,
    status: 2
  }, 2);
  run('status', {
    id,
    status: 1
  }, 2);
  run('status', {
    id,
    status: 2
  }, 2);
  run('status', {
    id,
    status: 3
  }, 1);
  deny('pay',{id,method:'Plin',ref:''},1)
  deny('pay',{id,method:'Yape',ref:''},1)
  deny('pay',{id,method:'Yape',ref:'',verified:true,amount:12},1)
  run('pay', {
    id,verified:true,amount:6400,
    method,
    ref: ''
  }, 1);
  deny('pay', {
    id,
    method,
    ref: ''
  }, 1);
  deny('delete', {
    id,
    reason: 'Error'
  });
  deny('refund', {
    id,
    reason: 'Error'
  }, 1);
}
assert.equal(summary(d).sales, 19200);
run('refund', {
  id: 4,
  reason: 'Prueba'
});
assert.equal(summary(d).pending, 6400);
deny('close', {
  counts: [0, 0, 0],
  note: ''
});
run('pay', {
  id: 4,
  method: 'Yape',verified:true,amount:6400,
  ref: '123'
}, 1);
deny('stock', {
  name: 'Limón',
  amount: 2000,
  min: 500,
  unit: 'kg'
}, 1);
run('stock', {
  name: 'Limón',
  amount: 2000,
  min: 500,
  unit: 'kg'
});
run('move', {
  type: 'Compra',
  id: 0,
  q: 3000,
  amount: 1200,
  name: 'Mercado'
});
assert.equal(m.stock[0].amount, 5000);
run('move', {
  type: 'Retiro',
  amount: 400,
  name: 'Depósito'
});
run('move', {
  type: 'Gasto',
  amount: 1500,
  name: 'Gas'
});
run('move', {
  type: 'Ingreso',
  amount: 1000,
  name: 'Cambio'
});
assert.deepEqual(summary(d).expected, [24300, 12800]);
assert.equal(summary(d).net, 16500);
run('close', {
  counts: [24200, 12800],
  note: 'Faltó un sol'
});
assert.equal(m.days[today()].diff, -100);
deny('open', {
  amount: 0
});
deny('order', order, 1);
deny('user', {
  name: 'user',
  email: 'a@a.com',
  role: 0
}, 1);
console.log('OK: jornada, anulaciones, 3 roles, 2 métodos, gastos, compras y cuadre.');

const branch=initial('owner')
let shift=example(branch)
function operate(action,p={},role=0){shift=apply(branch,shift,{action,...p},role,'QA')}
const delivery={channel:'Delivery',customer:'Luz',address:'Calle Azul 123',items:[{id:0,q:2}],note:''}
assert.throws(()=>operate('portions',{id:0,left:2},1))
operate('portions',{id:0,left:2},2)
assert.throws(()=>operate('order',{...delivery,customer:''},1))
assert.throws(()=>operate('order',{...delivery,address:''},1))
operate('order',delivery,1)
assert.equal(branch.menu[0].left,0)
assert.throws(()=>operate('order',delivery,1))
operate('order',{...delivery,id:19,channel:'Para llevar',items:[{id:0,q:1}]},1)
assert.equal(shift.orders[0].address,'')
assert.equal(branch.menu[0].left,1)
operate('delete',{id:19,reason:'Anulación'},1)
assert.equal(branch.menu[0].left,2)
operate('portions',{id:0,left:0},2)
assert.throws(()=>operate('order',delivery,1))
operate('portions',{id:0,left:null},2)
operate('order',delivery,1)
console.log('OK disponibilidad, canales, validación, edición y restitución')

const prior=initial('admin')
const historic=example(prior)
historic.orders.forEach(o=>{o.paid='Plin';o.status=3})
const ledger=summary(historic)
assert.equal(ledger.payments[2],ledger.sales)
apply(prior,historic,{action:'close',counts:ledger.expected,note:''},0,'Admin')
assert.equal(summary(historic).diff,0)
