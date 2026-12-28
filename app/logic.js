import { today, remaining, collected, roles, closingMethods, methods, states, total, summary, day, money } from './model.js';
const check = (x, msg = 'Revisa los datos ingresados.') => {
  if (!x) throw Error(msg);
};
const num = (n, min = 0, max = 99999999) => {
  check(Number.isInteger(n) && n >= min && n <= max);
  return n;
};
const str = (s, l = 80, req = true) => {
  check(typeof s === 'string' && s.trim().length <= l && (!req || s.trim()));
  return s.trim();
};
export function apply(m, d, p, role, who) {
  const a = p.action,
    admin = role === 0,
    now = Date.now();
  let msg = '',
    aud = [0];
  const active = () => check(d && !d.closed && m.current === d.date, 'Abre la caja antes de registrar operaciones.');
  check(admin || ['order', 'pay', 'status', 'delete'].includes(a) && role === 1 || ['status','portions'].includes(a) && role === 2, 'Acceso restringido.');
  if(a==='portions'){
    const item=m.menu.find(x=>x.id===p.id&&x.active)
    check(item,'Producto no disponible.')
    item.left=p.left===null?null:num(p.left,0,9999)
    msg=item.name+' · '+(item.left===null?'Disponible sin límite':item.left===0?'Agotado':item.left+' porciones disponibles')
    aud=[0,1,2]
  }else if (a === 'start') {
    m.menu.forEach(i=>i.left=null)
    check(m.demo);
    m.demo = false;
    m.current = null;
    m.count = 0;
    m.days = {};
    m.events = [];
    m.stock = [];
    d = null;
    msg = 'Modo real activado';
  } else if (a === 'open') {
    check(!m.current && !m.days[today()], 'Ya existe una jornada para esta fecha.');
    d = day(today(), num(p.amount));
    m.current = d.date;
    msg = 'Caja abierta con ' + money(d.amount);
    aud = [0, 1, 2];
  } else if (a === 'close') {
    active();
    check(!d.orders.some(o => !o.deleted && (!o.paid || o.status !== 3)), 'Faltan pedidos por cobrar o servir.');
    d.counts = closingMethods(d).map((_, i) => num(p.counts[i]));
    d.closed = now;
    d.note = str(p.note, 300, false);
    m.current = null;
    msg = 'Caja cerrada · Diferencia ' + money(summary(d).diff);
    aud = [0, 1, 2];
  } else if (a === 'move') {
    active();
    check(['Gasto', 'Ingreso', 'Retiro', 'Compra'].includes(p.type));
    const x = {
      at: now,
      amount: num(p.amount, 1),
      name: str(p.name),
      type: p.type
    };
    if (p.type === 'Compra') {
      const item = m.stock.find(s => s.id === p.id);
      check(item);
      const q = num(p.q, 1);
      item.amount = num(item.amount + q);
      x.name = item.name + ' +' + q / 1000 + ' ' + item.unit + ' · ' + x.name;
    }
    d.moves.unshift(x);
    msg = x.type + ' · ' + x.name + ' ' + money(x.amount);
  } else if (a === 'menu') {
    const item = m.menu.find(i => i.id === p.id);
    const change = {
      name: str(p.name, 50),
      price: num(p.price, 1, 1000000),
      category: str(p.category, 30),
      active: !!p.active
    };
    if (item) Object.assign(item, change);else m.menu.push({
      ...change,
      id: m.menu.length
    });
    msg = 'Carta actualizada · ' + change.name;
    aud = [0, 1];
  } else if (a === 'stock') {
    const item = m.stock.find(i => i.id === p.id);
    const change = {
      name: str(p.name, 50),
      unit: str(p.unit, 15),
      amount: num(p.amount),
      min: num(p.min)
    };
    if (item) Object.assign(item, change);else m.stock.push({
      ...change,
      id: m.stock.length
    });
    msg = 'Inventario · ' + change.name + ' ' + change.amount / 1000 + ' ' + change.unit;
  } else if (a === 'tables') {
    m.tables = num(p.tables, 1, 200);
    msg = 'Mesas configuradas · ' + m.tables;
  } else if (a === 'user') {
    const email = str(p.email, 150).toLowerCase();
    check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) && email !== m.email && email !== p.self, 'Ingresa otro correo válido.');
    m.users = m.users.filter(u => u.email !== email);
    if (!p.remove) m.users.push({
      email,
      role: num(p.role, 0, 3),
      name: str(p.name, 50)
    });
    msg = (p.remove ? 'Acceso retirado · ' : 'Acceso actualizado · ') + email;
  } else if (a === 'task') {
    check(/^\d{4}-\d{2}-\d{2}$/.test(p.date));
    m.tasks[p.date] = str(p.note, 250, false);
    msg = 'Calendario actualizado · ' + p.date;
  } else {
    active();
    const o = d.orders.find(x => x.id === p.id && !x.deleted);
    if (a !== 'order' || p.id) check(o, 'El pedido ya no está disponible.');
    const adjust=(before,after)=>{
      for(const i of m.menu){
        const change=(after.find(y=>y.id===i.id)?.q||0)-(before.find(y=>y.id===i.id)?.q||0)
        if(change>0)check(i.active,'Este plato ya no está disponible.')
        if(i.left==null||!change)continue
        check(i.left>=change,i.name+' · Quedan '+i.left+' porciones.')
        i.left-=change
        if(change>0&&i.left<=3)msg+=' · '+i.name+(i.left?' · Quedan '+i.left:' agotado')
      }
    }
    const label = x => (x.channel&&x.channel!=='Salón'?x.channel:'Mesa ' + String(x.table).padStart(2, '0')) + ' · #' + x.id + ' · ';
    aud = [0, 1, 2];
    if (a === 'order') {
      check(!o || !o.webId && !collected(o) && (admin || o.status < 2), 'Solo se modifican pedidos sin cobrar y autorizados.');
      check(Array.isArray(p.items) && p.items.length && p.items.length <= 100 && new Set(p.items.map(i => i.id)).size === p.items.length, 'Agrega platos al pedido.');
      const items = p.items.map(x => {
        const old = o?.items.find(i => i.id === x.id);
        const i = old || m.menu.find(i => i.id === x.id && i.active);
        check(i, 'Producto no disponible.');
        return {
          ...i,
          q: num(x.q, 1, 99)
        };
      });
      const changes = {
        channel:p.channel||'Salón',
        table: !p.channel||p.channel==='Salón'?num(p.table,1,Math.max(m.tables,o?.table||0)):null,
        customer:p.channel&&p.channel!=='Salón'?str(p.customer,60):'',
        address:p.channel==='Delivery'?str(p.address,180):'',
        phone:p.channel==='Delivery'?str(p.phone||'',25,false):'',
        items,
        note: str(p.note, 300, false),
        status: 0,
        servedAt: null
      };
      check(['Salón','Para llevar','Delivery'].includes(changes.channel))
      adjust(o?.items||[],items)
      const order = o || {
        id: ++m.count,
        at: now,
        paid: '',
        who
      };
      Object.assign(order, changes);
      if (!o) d.orders.unshift(order);
      msg = label(order) + (o ? 'Pedido modificado' : 'Nuevo pedido')+msg;
    } else if (a === 'status') {
      check(p.status === o.status + 1 && p.status <= 3 && (admin || role === 2 || p.status === 3), 'Cambio de estado no permitido.');
      o.status = p.status;
      if (o.status === 3) o.servedAt = now;
      msg = label(o) + (o.status===3&&!o.table?'Entregado':states[o.status]);
    } else if (a === 'pay') {
      check(!o.paid && methods.includes(p.method), 'Verifica el pago.');
      const split = !!p.partial && m.web && m.web.plan!=='Basic'
      const tip=split?num(p.tip||0,0,100000):0
      const due=remaining(o)+tip
      const amount=split?num(p.amount,1+tip,due):due
      if(p.method==='Yape'){
        check(p.verified===true && p.amount===amount,'Verifica el abono de este pedido en Yape antes de marcarlo como pagado.')
      }
      o.tip=(o.tip||0)+tip
      o.parts ||= []
      check(o.parts.length<100||amount===due,'Completa el saldo en un solo pago.')
      o.parts.push({method:p.method,amount,at:now,who,ref:str(p.ref,60,false),tip})
      o.paid=amount===due?(new Set(o.parts.map(x=>x.method)).size>1?'Mixto':p.method):'';
      o.payAt = now;
      o.ref = str(p.ref, 60, false);
      o.cashier = who;
      msg = label(o) + (o.paid?'Cobrado · ':'Abono · ') + money(amount) + ' · ' + p.method;
      aud = [0, 1];
    } else if (a === 'delete' || a === 'refund') {
      check(admin || !o.paid && o.status === 0, 'Solicita autorización al administrador.');
      if (a === 'refund') check(collected(o));else check(!collected(o), 'Registra primero la devolución del pago.');
      const reason = str(p.reason, 150);
      msg = label(o) + (a === 'delete' ? 'Eliminado' : 'Devolución ' + o.paid + ' ' + money(collected(o))) + ' · ' + reason;
      if (a === 'delete'){if(o.status===0)adjust(o.items,[]);o.deleted=true}else {
        o.paid = '';
        o.ref = '';o.parts=[];o.tip=0;
        aud = [0, 1];
      }
    } else check(false);
  }
  const event = {
    id: ++m.serial,
    at: now,
    msg,
    who,
    for: aud,
    action: a
  };
  m.events = [event, ...m.events].slice(0, 80);
  if (d && (!d.closed || a === 'close')) {
    d.audit.unshift(event);
    m.days[d.date] = summary(d);
  }
  return d;
}
