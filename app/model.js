export const roles = ['Administrador', 'Mesero', 'Cocinero','Repartidor'];
export const states = ['Pendiente', 'En preparación', 'Listo', 'Servido'];
export const methods = ['Efectivo', 'Yape'];
// The third ledger column belongs to legacy payments. Never reassign those sales.
export const ledgerMethods = [...methods, 'Plin'];
export const closingMethods = d => d.orders.some(o=>!o.deleted && o.paid===ledgerMethods[2]) || d.counts?.[2] ? ledgerMethods : methods;
export const money = n => 'S/ ' + (n / 100).toFixed(2);
export const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
export const total = o => sum(o.items, i => i.price * i.q)+(o.fee||0)+(o.tip||0)-(o.discount||0);
export const collected=(o,method)=>o.parts?.length ? sum(o.parts,x=>!method||x.method===method?x.amount:0) : o.paid&&(!method||o.paid===method)?total(o):0
export const remaining=o=>total(o)-collected(o)
export const today = () => new Date(Date.now() - 18000000).toISOString().slice(0, 10);
export const clock = t => new Date(t).toLocaleTimeString('es-PE', {
  timeZone: 'America/Lima',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
});
export const names = ['Ceviche clásico', 'Arroz con mariscos', 'Chicharrón de pescado', 'Chicha morada', 'Ceviche mixto', 'Pescado frito', 'Causa limeña', 'Limonada', 'Jalea mixta', 'Leche de tigre', 'Lomo saltado', 'Inca Kola', 'Parihuela', 'Chaufa de mariscos', 'Trío marino', 'Agua mineral'];
export function initial(owner) {
  const menu = names.map((name, id) => ({
    id,
    name,
    price: [32, 35, 30, 12, 38, 30, 18, 12, 48, 15, 34, 6, 39, 32, 45, 4][id] * 100,
    category: [3, 7, 11, 15].includes(id) ? 'Bebidas' : [6, 9].includes(id) ? 'Entradas' : 'Platos',
    active: true
  }));
  return {
    owner,
    menu,
    users: [],
    demo: true,
    count: 18,
    days: {},
    current: null,
    stock: [],
    tasks: {},
    tables: 20,
    events: [],
    serial: 0
  };
}
export function day(date, amount) {
  return {
    date,
    opened: Date.now(),
    amount,
    orders: [],
    moves: [],
    closed: null,
    counts: [],
    audit: []
  };
}
export function example(m) {
  let d = day(today(), 15000);
  d.opened -= 3600000;
  const rows = [[4, 1, 0, [[0, 2], [1, 1], [3, 1]], 8], [7, 2, 0, [[4, 1], [2, 1], [7, 1]], 13], [2, 3, 2, [[8, 1], [9, 2], [11, 2]], 22], [10, 0, 0, [[14, 1], [3, 1]], 2], [5, 1, 0, [[5, 2], [6, 1], [15, 1]], 11], [1, 3, 1, [[10, 1], [13, 1], [7, 1]], 26], [8, 2, 2, [[12, 1], [15, 1]], 17], [3, 0, 0, [[1, 1], [0, 1]], 1], [6, 3, 0, [[2, 2], [3, 1]], 28]];
  d.orders = rows.map(([table, status, paid, items, mins], i) => ({
    id: 18 - i,
    table,
    status,
    paid: methods[paid - 1] || '',
    items: items.map(([id, q]) => ({
      ...m.menu[id],
      q
    })),
    at: Date.now() - mins * 60000,
    note: i === 0 ? 'Un ceviche sin ají' : '',
    who: 'Mesero'
  }));
  m.current = d.date;
  m.days[d.date] = summary(d);
  m.events = [{
    id: ++m.serial,
    msg: 'Mesa 07 · Pedido listo para servir',
    at: Date.now() - 120000,
    for: [0, 1]
  }, {
    id: ++m.serial,
    msg: 'Mesa 10 · Nuevo pedido',
    at: Date.now() - 60000,
    for: [0, 1, 2]
  }].reverse();
  return d;
}
export function summary(d) {
  const orders = d.orders.filter(o => !o.deleted),
    payments = closingMethods(d).map(x => sum(orders,o=>collected(o,x)));
  const sales = sum(payments, x => x),
    pending = sum(orders,remaining);
  const costs = sum(d.moves.filter(m => ['Gasto', 'Compra'].includes(m.type)), m => m.amount);
  const expected = payments.map((p, i) => p + (i ? 0 : d.amount + sum(d.moves, m => m.type === 'Ingreso' ? m.amount : -m.amount)));
  return {
    date: d.date,
    closed: d.closed,
    qty: orders.length,
    sales,
    pending,
    costs,
    net: sales - costs,
    expected,
    payments,
    diff: d.closed ? sum(d.counts, x => x) - sum(expected, x => x) : 0
  };
}
