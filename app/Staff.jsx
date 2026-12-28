'use client';

import {DigitalStaff,Driver} from './DigitalStaff'
import {remaining,collected} from './model'
import Reports from './Reports'
import Receipt from './Receipt'
import {useLocal} from './Local'
import Control from './Control'
import {fish,waves} from './mark.js'
import {Delete,KeyRound,UserRound,UserRoundPlus} from 'lucide-react'
import { useState, useEffect, useRef } from 'react';
import { Bike, ShoppingBag, LogOut, ShieldCheck, Waves, ReceiptText, ChefHat, Wallet, CalendarDays, BookOpen, Boxes, ChartNoAxesCombined, Users, Settings, Bell, ChevronDown, Menu, X, Search, Plus, Minus, Ellipsis, Clock3, LayoutGrid, List, Check, ChevronLeft, ChevronRight, SlidersHorizontal, CheckCheck, CircleCheck, Trash2, Pencil, HandCoins, CookingPot, ConciergeBell, Utensils, ShoppingBasket, Download, Printer, ArrowDownLeft, ArrowUpRight, Info, Monitor, RefreshCw, PanelLeft, CalendarCheck, History, Store, Eye, Lock, NotebookPen, CircleHelp, TriangleAlert, CheckCircle2, PackageOpen, ClipboardList, Banknote, Filter } from 'lucide-react';
import { money, roles, states, methods, closingMethods, clock, summary, total, sum } from './model';
const nav = [['Pedidos', ReceiptText], ['Cocina', ChefHat], ['Caja', Wallet], ['Calendario', CalendarDays], ['Carta', BookOpen], ['Inventario', Boxes], ['Reportes', ChartNoAxesCombined], ['Equipo', Users], ['Ajustes', Settings]];
const tabs = ['Todos', 'Pendientes', 'En preparación', 'Listos', 'Servidos'];
const etapa = ['Empezar preparación', 'Marcar listo', 'Marcar servido'];
const fmt = (date, options = {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric'
}) => new Date(date + 'T12:00:00').toLocaleDateString('es-PE', options).replace(/^./, x => x.toUpperCase());
const table = o => o.channel&&o.channel!=='Salón'?o.channel+' · '+o.customer:'Mesa ' + String(o.table).padStart(2, '0');
const code = o => '#' + String(o.id).padStart(3, '0');
const match = (s, q) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').includes(q.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''));
const cents = (n, scale = 100) => Math.round(Number(n) * scale);
function Photo({
  item
}) {
  const b=useLocal()
  if(b.slug!=='yafrank')return <span className="photo alt"><Utensils/></span>
  if(item.digitalId!=null)return <img className="photo" alt="" src={"/mar/plato-"+item.digitalId+".webp"}/>
  return item.id < 16 ? <span aria-hidden className="photo" style={{
    backgroundPosition: item.id % 4 * 100 / 3 + '% ' + Math.floor(item.id / 4) * 100 / 3 + '%'
  }} /> : <span className="photo alt"><Utensils /></span>;
}
function SearchBox({
  value,
  set,
  placeholder
}) {
  return <div className="search"><Search size={18} /><input placeholder={placeholder} type="search" aria-label={placeholder} value={value} onChange={e => set(e.target.value)} /></div>;
}
function Icon({
  label,
  children,
  active,
  onClick
}) {
  return <button type="button" title={label} aria-label={label} className={'icon ' + (active ? 'selected' : '')} onClick={onClick}>{children}</button>;
}
function Status({
  o
}) {
  return <span className={'pill s' + o.status}><i />{!o.table&&o.status===3?'Entregado':states[o.status]}</span>;
}
function Paid({
  o
}) {
  return <span className={'pay ' + (o.paid ? 'done' : '')}>{o.paid ? <CheckCircle2 size={15} /> : <Clock3 size={15} />}{o.paid ? 'Pagado' : o.parts?.length?'Falta '+money(remaining(o)):'Por cobrar'}</span>;
}
function Empty({
  children
}) {
  return <div className="empty"><PackageOpen size={32} />{children}</div>;
}
function Row({
  title,
  value
}) {
  return <div className="between line"><span>{title}</span><b>{value}</b></div>;
}
function Field({
  label,
  name,
  type = 'text',
  val,
  placeholder,
  optional = false,
  maxLength = 80,
  ...other
}) {
  return <label>{label}<input {...type === 'number' ? {
      min: 0,
      step: 0.01,
      max: 999999.99
    } : {}} name={name} type={type} required={!optional} defaultValue={val} placeholder={placeholder} maxLength={maxLength} {...other} /></label>;
}
function Select({
  label,
  children,
  ...props
}) {
  return <div className="select"><select aria-label={label} {...props}>{children}</select><ChevronDown size={16} /></div>;
}
function Modal({
  title,
  close,
  children,
  wide,
  error,
  busy
}) {
  const el = useRef(null);
  useEffect(() => {
    const node = el.current;
    node.showModal();
    return () => node.close();
  }, []);
  return <dialog ref={el} className={wide ? 'wide' : ''} aria-label={title} onCancel={e => {
    e.preventDefault();
    close();
  }} onClick={e => {
    if (e.target === el.current && !busy) close();
  }}><section><div className="between head"><h2>{title}</h2><Icon label="Cerrar" onClick={close}><X /></Icon></div>{error && <div role="alert" className="error">{error}</div>}<fieldset disabled={busy}>{children}</fieldset></section></dialog>;
}
function Items({
  o,
  kitchen,
  all
}) {
  return <div className="items">{o.items.slice(0, all ? Infinity : 3).map(i => <div key={i.id} className="food"><Photo item={i} /><span className="qty">{i.q}×</span><span className="foodname">{i.name}</span>{!kitchen && <span className="price">{money(i.q * i.price)}</span>}</div>)}{!all && o.items.length > 3 && <small>+ {o.items.length - 3} más</small>}</div>;
}
function download(title, rows) {
  const csv = rows.map(row => row.map(x => '"' + String(x).replace(/^[+=@-](?=[^0-9])/, "'$&").replaceAll('"', '""') + '"').join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + csv], {
    type: 'text/csv;charset=utf-8'
  }));
  a.download = (location.pathname.split('/')[2]||'YAFRANK')+'-' + title + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
function Dashboard({proof,exit,platform}) {
  const local=useLocal()
  const [control,showControl]=useState(platform)

  async function leave(remember=true){
    await fetch('/api/erp',{method:'POST',headers:{'Content-Type':'application/json','x-local':local.slug,'x-yaf-pin-proof':proof},body:JSON.stringify({action:'lock'})}).catch(()=>{})
    exit(remember)
  }
  const [channel,channelSet]=useState('Todos');
  const [data, setData] = useState(null),
    [page, go] = useState(0),
    [as, asRole] = useState(null),
    [side, showSide] = useState(false),
    [mod, modal] = useState(null),
    [error, err] = useState(''),
    [busy, wait] = useState(false),
    [toast, say] = useState(''),
    [offline, off] = useState(''),
    [read, mark] = useState(0),
    [tab, T] = useState(0),
    [pay, P] = useState('Todos los pagos'),
    [list, L] = useState(false),
    [q, Q] = useState(''),
    [sort, S] = useState('Recientes'),
    [month, M] = useState(''),
    [date, D] = useState(''),
    [past, H] = useState(null),
    [large, big] = useState(false),
    [now, N] = useState(Date.now()),
    [period, R] = useState('');
  const dataRef = useRef(null),
    saving = useRef(false),
    roleRef = useRef(0);
  function sync(x) {
    if (x.unchanged || x.version < (dataRef.current?.version || 0)) return;
    if (!dataRef.current || x.role !== dataRef.current.role) {
      go(x.role === 2 ? 1 : 0);
      asRole(x.role);
      roleRef.current = x.role;
      modal(null);
      M(x.today.slice(0, 7));
      R(x.today.slice(0, 7));
      D(x.today);
    }
    dataRef.current = x;
    setData(x);
  }
  async function call(body, path = '') {
    const r = await fetch('/api/erp' + path, body ? {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json','x-local':local.slug,'x-yaf-pin-proof':proof
      },
      body: JSON.stringify(body)
    } : {
      cache: 'no-store',headers:{'x-local':local.slug,'x-yaf-pin-proof':proof}
    });
    if (!r.headers.get('content-type')?.includes('json')) throw Error('No se pudo conectar. Vuelve a cargar la página.');
    const x = await r.json();
    if (!r.ok) {
      if (r.status === 401 || (!body&&r.status===403)) {
        exit();
        setData(null);
        dataRef.current = null;
      }
      throw Error(x.error);
    }
    return x;
  }
  async function refresh() {
    if (saving.current) return;
    try {
      const before = dataRef.current,
        x = await call(null, before ? '?v=' + before.version + '&day=' + before.today : '');
      if (saving.current || dataRef.current !== before) return;
      off('');
      if (before && !x.unchanged && x.meta.events[0]?.id > (before.meta.events[0]?.id || 0)) {
        const update = x.meta.events.find(e => e.id > (before.meta.events[0]?.id || 0) && e.for.includes(roleRef.current));
        if (update) say(update.msg);
      }
      if(x.role===1&&x.meta.digital.inbox.some(r=>!before?.meta.digital?.inbox?.some(t=>t.id===r.id)))say('Nueva solicitud en la carta digital')
      sync(x);
      N(Date.now());
    } catch (e) {
      off(e.message);
    }
  }
  useEffect(() => {
    mark(Number(localStorage['read:'+local.slug] || 0));
    big(localStorage.yafsize === 'true');
    refresh();
    let id = setInterval(refresh, 5000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (toast) {
      let id = setTimeout(() => say(''), 3800);
      return () => clearTimeout(id);
    }
  }, [toast]);
  if (!data) return <div className="loading"><h2>{local.name}</h2>{offline || 'Cargando pedidos…'}{offline && <button onClick={refresh}>Reintentar</button>}</div>;
  const {
      meta: m,
      day: d,
      today,
      version,
      role
    } = data,
    view = role || as || 0,
    admin = view === 0,
    kitchen = view === 2,
    board = page === 1,
    opening = !!m.current;
  const permitted = admin ? [0, 1, 2, 3, 4, 5, 6, 7, 8] : kitchen ? [1] : [0];
  const orders = (d?.orders || []).filter(o => !o.deleted),
    events = m.events.filter(e => e.for.includes(view)),
    unread = events.filter(e => e.id > read).length+(m.digital.inbox?.length||0);
  const s = d && admin ? summary(d) : null;
  const f = mod?.item,
    kind = mod?.kind,
    o = orders.find(z => z.id === f?.id),
    access = admin || view === 1;
  function open(kind, item = null, request = null) {
    err('');
    modal({
      kind,
      item,request,
      version,
      day: m.current,
      demo: m.demo,
      menu: m.menu
    });
    showSide(false);
  }
  function close() {
    if (!saving.current) {
      modal(null);
      err('');
    }
  }
  function jump(i) {
    go(i);channelSet('Todos');
    showSide(false);
    close();
    T(0);
    Q('');
    P('Todos los pagos');
    S(i === 1 ? 'Antiguos' : 'Recientes');
  }
  async function save(p, message, after) {
    if (saving.current) return;
    saving.current = true;
    wait(true);
    err('');
    try {
      const isTicket = ['pay', 'status', 'delete', 'refund', 'order'].includes(p.action);
      let expected = mod?.version ?? version;
      if (isTicket && mod && mod.day === m.current && mod.demo === m.demo && (!p.id || JSON.stringify(f) === JSON.stringify(o)) && (p.action !== 'order' || JSON.stringify(mod.menu) === JSON.stringify(m.menu))) expected = version;
      const x = await call({
        ...p,
        view,
        version: expected
      });
      if(x.locked){exit();return}
      sync(x);
      off('');
      modal(null);
      say(message || x.meta.events[0]?.msg);
      if (after) after(x);
    } catch (e) {
      if (mod) err(e.message);else say(e.message);
      if (e.message.includes('otro usuario') || e.message.includes('jornada cambió')) {
        const update = await call(null).catch(() => null);
        if (update) sync(update);
        if (p.action === 'order' && !p.id && update && mod.day === update.meta.current && mod.demo === update.meta.demo && JSON.stringify(mod.menu) === JSON.stringify(update.meta.menu)) err('El equipo hizo cambios. Conservamos tu pedido. Vuelve a enviarlo.');else {
          modal(null);
          say('El equipo hizo cambios. Revisa los datos antes de continuar.');
        }
      }
    } finally {
      saving.current = false;
      wait(false);
    }
  }
  function roleChange(i) {
    asRole(i);
    roleRef.current = i;
    jump(i === 2 ? 1 : 0);
  }
  const on = fn => e => {
    e.preventDefault();
    fn(Object.fromEntries(new FormData(e.currentTarget)));
  };
  const submit = (title, danger = false) => <button className={danger ? 'danger' : 'primary'} disabled={busy}>{busy ? 'Guardando…' : title}</button>;
  const newOrder = () => opening ? open('order') : admin ? open('open') : say('Pide al administrador que abra la caja.');
  const toolbar = (label, click, icon = <Plus size={20} />) => <button className="primary" onClick={click}>{icon}{label}</button>;
  const rows = orders.filter(o => (channel==='Todos'||(o.channel||'Salón')===channel)&&(!tab ? !board || o.status < 3 : o.status === tab - 1) && (pay === 'Todos los pagos' || (pay === 'Pagados' ? o.paid : !o.paid)) && match([table(o), o.table, code(o), ...o.items.map(i => i.name)].join(' '), q)).sort((a, b) => sort === 'Por mesa' ? a.table - b.table : sort === 'Recientes' ? b.id - a.id : a.at - b.at);
  const next = o => <button className="primary" disabled={busy} onClick={() => save({
    action: 'status',
    id: o.id,
    status: o.status + 1
  })}>{o.status === 0 ? <CookingPot /> : o.status === 1 ? <ConciergeBell /> : <CheckCheck />}{!o.table&&o.status===2?'Marcar entregado':etapa[o.status]}</button>;
  const elapsed = o => {
    if (o.status === 3 && o.servedAt) return clock(o.servedAt);
    const mins = Math.max(0, Math.floor(((o.servedAt || now) - o.at) / 60000));
    return mins >= 60 ? Math.floor(mins / 60) + ' h ' + mins % 60 + ' min' : mins + ' min';
  };
  const action = board ? toolbar('Disponibilidad',()=>open('availability'),<ClipboardList/>) : page === 0 ? toolbar('Nuevo pedido', newOrder) : page === 2 ? opening ? toolbar('Cerrar caja', () => open('close'), <Lock />) : !m.days[today] ? toolbar('Abrir caja', () => open('open')) : null : page === 4 ? toolbar('Nuevo producto', () => open('menu')) : page === 5 ? toolbar('Nuevo insumo', () => open('stock')) : page === 7 ? toolbar('Agregar trabajador', () => open('user')) : null;
  const periodDays = admin ? Object.values(m.days).filter(day => day.date.startsWith(period)).sort((a, b) => b.date.localeCompare(a.date)) : [];
  const metrics = arr => <div className="metrics">{arr.map(([label, value]) => <div className="panel" key={label}><span>{label}</span><h2>{value}</h2></div>)}</div>;
  const showDay = async date => {
    try {
      let x = await call(null, '?date=' + date);
      H(x.day);
      open('history');
    } catch (e) {
      say(e.message);
    }
  };
  const history = day => <>{day ? <><h3>{fmt(day.date)}</h3><p>Apertura {clock(day.opened)} · {day.closed ? 'Cierre ' + clock(day.closed) : 'Caja abierta'}</p><Row title="Fondo inicial" value={money(day.amount)} />{closingMethods(day).map((x, i) => <Row key={x} title={x + ' · cobrado'} value={money(summary(day).payments[i])} />)}<Row title="Gastos y compras" value={money(summary(day).costs)} />{day.closed && <>{closingMethods(day).map((x, i) => <Row key={x} title={x + ' · contado / esperado'} value={money(day.counts[i]) + ' / ' + money(summary(day).expected[i])} />)}<Row title="Diferencia" value={money(summary(day).diff)} /><p>{day.note}</p></>}<h3>Historial del día</h3>{day.audit.map(e => <Row key={e.id} title={e.msg + ' · ' + e.who} value={clock(e.at)} />)}<h3>Pedidos</h3>{day.orders.map(x => <div key={x.id}><Row title={table(x) + ' · ' + code(x) + ' · ' + (x.deleted ? 'Eliminado' : x.paid || 'Por cobrar')} value={money(total(x))} /><small>{x.items.map(i => i.q + '× ' + i.name).join(', ')} {x.ref || ''}</small>{day.closed&&!x.deleted&&<button className="archiveBtn" onClick={()=>open('archiveReceipt',x)}><ReceiptText size={16}/>Ver boleta {code(x)}</button>}</div>)}<button onClick={() => download(day.date, [['Pedido', 'Mesa o cliente', 'Hora', 'Estado', 'Método', 'Total S/', 'Detalle', 'Referencia'], ...day.orders.map(x => [code(x), table(x), clock(x.at), x.deleted ? 'Eliminado' : !x.table&&x.status===3?'Entregado':states[x.status], x.paid, total(x) / 100, x.items.map(i => i.q + '× ' + i.name).join(', '), x.ref || ''])])}><Download />Exportar pedidos</button></> : <Empty>Sin jornada registrada</Empty>}</>;
  const titles = {receipt:'Boleta de prueba',archiveReceipt:'Boleta de prueba',pin:'Cambiar mi PIN',availability:'Disponibilidad de platos',portions:f?.name,
    order: f ? 'Modificar pedido' : 'Nuevo pedido',
    detail: o ? table(o) + ' · Pedido ' + code(o) : 'Pedido',
    pay: 'Cobrar pedido',
    delete: 'Eliminar pedido',
    refund: 'Registrar devolución',
    open: 'Abrir caja',
    close: 'Cuadre y cierre',
    start: 'Empezar a trabajar',
    menu: f ? 'Editar producto' : 'Nuevo producto',
    stock: f ? 'Ajustar insumo' : 'Nuevo insumo',
    user: f ? 'Editar acceso' : 'Agregar trabajador',
    remove: 'Retirar acceso',
    move: f || 'Movimiento de caja',
    alerts: 'Notificaciones',
    profile: 'Perfil y vistas',
    history: 'Detalle de jornada',
    filters: 'Filtrar pedidos',
    help: 'Ayuda rápida'
  };
  const brand = <Brand/>;
  if(control&&data.superadmin&&!data.temporary)return <Control proof={proof} back={()=>showControl(false)} exit={()=>leave(false)}/>


  return <div className={'shell ' + (large ? 'large ' : '') + (side ? 'show' : '')}>
 {side && <button aria-label="Cerrar menú" className="shade" onClick={() => showSide(false)} />}
 <aside>{brand}<nav>{permitted.filter(i => i < 8).map(i => {
          const [label, I] = nav[i];
          return <div key={i}>{(i === permitted[0] || i === 4) && <div className="group">{i === 4 ? 'Gestión' : 'Operación'}</div>}<button aria-current={page === i ? 'page' : undefined} className={page === i ? 'active' : ''} onClick={() => jump(i)}><I />{label}{i === 1 && orders.filter(o => o.status < 2).length > 0 && <em>{orders.filter(o => o.status < 2).length}</em>}</button></div>;
        })}</nav>
 <div className="bottom">{admin&&data.superadmin&&<button onClick={()=>{showSide(false);data.temporary?open('pin'):showControl(true)}}><ShieldCheck/>Superadmin</button>}{m.demo && <button className="demo" onClick={() => open(admin ? 'start' : 'profile')}><Monitor />Modo de prueba</button>}{admin && <button className={page === 8 ? 'active' : ''} onClick={() => jump(8)}><Settings />Ajustes</button>}<button onClick={() => open('help')}><CircleHelp />Ayuda</button><button onClick={()=>leave()}><Lock/>Bloquear</button></div></aside>
 <main>
 <header><div className="mobile"><Icon label="Menú" onClick={() => showSide(true)}><Menu /></Icon>{brand}</div><div className="date"><CalendarDays />{fmt(today)}</div><div className="grow" /><button className={'cash ' + (opening ? 'green' : '')} onClick={() => admin ? jump(2) : say(opening ? 'Jornada del ' + m.current : 'Solicita la apertura al administrador')}><i />{opening ? 'Caja abierta' : 'Caja cerrada'}</button><div className="notif"><Icon label="Notificaciones" onClick={() => {
            open('alerts');
            localStorage['read:'+local.slug] = m.serial || events[0]?.id || 0;
            mark(+localStorage['read:'+local.slug]);
          }}><Bell /></Icon>{unread > 0 && <i />}</div><button className="profile" onClick={() => open('profile')} aria-label="Perfil y vistas"><span className="avatar">{roles[view].slice(0, 2).toUpperCase()}</span><span>{roles[view]}</span><ChevronDown size={16} /></button></header>
 <div className="content">
 {offline && <div className="error" role="alert">{offline} · Reintentando conexión…</div>}
 {control&&!data.superadmin&&<p className="pinWarning">Solo el titular tiene acceso al panel de restaurantes.</p>}
 {control&&data.superadmin&&data.temporary&&<p className="pinWarning">Para abrir Superadmin, cambia el PIN inicial e ingresa de nuevo.</p>}
 {data.temporary&&<div className="pinWarning"><KeyRound size={17}/>Estás usando el PIN inicial.<button onClick={()=>open('pin')}>Cambiar mi PIN</button></div>}
 {role===3?<Driver orders={orders} save={save}/>:<><div className="between heading"><div><h1>{nav[page][0]}</h1><p className="summary">{[orders.filter(x=>x.status!==3).length+' en curso · '+orders.filter(x=>!x.paid).length+' por cobrar',orders.filter(x=>x.status<2).length+' por preparar · '+orders.filter(x=>x.status===2).length+' listos','Ingresos, salidas y cierre de jornada','Aperturas, cierres y notas del local','Productos y precios de venta','Insumos y reposición','Ventas, cobros y saldo operativo','Integrantes y permisos de acceso','Configuración del local'][page]}</p></div>{action}</div>
 <DigitalStaff page={page} m={m} role={role|| (view? -1:0)} save={save} orders={orders} open={open}/>
 {page <= 1 && <>
 {opening&&m.menu.some(i=>i.active&&i.left!=null&&i.left<=3)&&<button className="remaining" onClick={()=>open('availability')}><TriangleAlert/> {m.menu.filter(i=>i.active&&i.left!=null&&i.left<=3).map(i=>i.name+' · '+(i.left===0?'Agotado':i.left+' disponibles')).join('   /   ')}</button>}
 <div className="tabs">{tabs.map((x, i) => <button key={i} aria-pressed={tab === i} onClick={() => T(i)}>{i > 0 && <i className={'s' + (i - 1)} />}{!i && board ? 'Activos' : x}<em>{orders.filter(o => !i ? !board || o.status < 3 : o.status === i - 1).length}</em></button>)}</div>
 <div className="tools"><SearchBox value={q} set={Q} placeholder="Buscar mesa, cliente o plato…" /><div className="grow" />{!board && <Select label="Estado de pago" value={pay} onChange={e => P(e.target.value)}>{['Todos los pagos', 'Por cobrar', 'Pagados'].map(x => <option key={x}>{x}</option>)}</Select>}<button className="filter" onClick={() => open('filters')}><SlidersHorizontal size={17} />{channel==='Todos'?'Filtros':channel}</button><div className="toggle"><Icon active={!list} label="Vista de tarjetas" onClick={() => L(false)}><LayoutGrid size={18} /></Icon><Icon active={list} label="Vista de lista" onClick={() => L(true)}><List size={19} /></Icon></div></div>
 <div className={list ? 'list' : 'tickets'}>{rows.map(o => <article key={o.id} className="ticket"><div className="cardtitle"><div><button className="table" onClick={() => open('detail', o)}>{o.channel==='Delivery'?<Bike/>:o.channel==='Para llevar'?<ShoppingBag/>:null}{table(o)}</button><div className="meta">{code(o)}<b>·</b><Clock3 size={14} />{elapsed(o)}</div></div><Status o={o} /><Icon label={'Opciones de ' + table(o)} onClick={() => open('detail', o)}><Ellipsis /></Icon></div>
 <Items o={o} kitchen={board} all={board} />{board && o.note && <p className="note">{o.note}</p>}
 <div className="foot">{board ? o.status < 3 ? next(o) : <span><CheckCheck /> {o.table?'Servido':'Entregado'}</span> : <><div>Total <strong>{money(total(o))}</strong></div><button className="linkpay" title={o.paid ? "Ver pago de " + table(o) : "Cobrar " + table(o)} onClick={() => open(o.paid ? 'detail' : 'pay', o)}><Paid o={o} /></button></>}</div></article>)}</div>
 {!rows.length && <Empty>{!opening ? 'La caja está cerrada.' : !orders.length ? 'Aún no hay pedidos.' : 'No hay pedidos con estos filtros.'}{!opening && admin && !m.days[today] ? toolbar('Abrir caja', () => open('open')) : orders.length > 0 && <button onClick={() => jump(page)}>Restablecer filtros</button>}</Empty>}
 </>}
 {page === 2 && admin && <>{m.demo && <div className="hint between">Estás usando dinero y pedidos de prueba.<button onClick={() => open('start')}>Pasar a caja real</button></div>}
 {d && s ? <><h3>{fmt(d.date)} · {d.closed ? 'Cerrada a las ' + clock(d.closed) : 'Abierta desde las ' + clock(d.opened)}</h3>
 {metrics([['Ventas cobradas', money(s.sales)], ['Por cobrar', money(s.pending)], ['Gastos y compras', money(s.costs)], ['Efectivo esperado', money(s.expected[0])]])}
 <div className="split"><section className="panel"><h2>Resumen de caja</h2><Row title="Fondo inicial" value={money(d.amount)} />{closingMethods(d).map((x, i) => <Row key={x} title={'Cobros · ' + x} value={money(s.payments[i])} />)}<Row title="Cobros menos gastos y compras" value={money(s.net)} />{d.closed && <Row title="Diferencia al cierre" value={money(s.diff)} />}<button onClick={() => {
                  H(d);
                  open('history');
                }}><History />Ver detalle del día</button></section>
 <section className="panel"><h2>Movimientos en efectivo</h2>{opening && <div className="wrap">{['Ingreso', 'Gasto', 'Retiro', 'Compra'].map(x => <button key={x} onClick={() => open('move', x)}><Plus />{x}</button>)}</div>}{d.moves.length ? d.moves.map((x, i) => <Row key={i} title={x.type + ' · ' + x.name} value={(x.type === 'Ingreso' ? '+' : '−') + money(x.amount)} />) : <Empty>Sin movimientos adicionales</Empty>}</section></div></> : <Empty>Sin apertura para hoy. Registra el fondo inicial para empezar.</Empty>}</>}
 {page === 3 && admin && <div className="split calendar"><section className="panel"><div className="between"><Icon label="Mes anterior" onClick={() => M(shiftMonth(month, -1))}><ChevronLeft /></Icon><h2>{fmt(month + '-01', {
                  month: 'long',
                  year: 'numeric'
                })}</h2><Icon label="Mes siguiente" onClick={() => M(shiftMonth(month, 1))}><ChevronRight /></Icon></div><div className="cal">{['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do'].map(x => <b key={x}>{x}</b>)}{Array.from({
                length: (new Date(month + '-01T12:00:00').getDay() + 6) % 7
              }, (_, i) => <span key={'n' + i} />)}{Array.from({
                length: new Date(+month.slice(0, 4), +month.slice(5), 0).getDate()
              }, (_, i) => {
                const dt = month + '-' + String(i + 1).padStart(2, '0'),
                  day = m.days[dt];
                return <button key={dt} className={(dt === date ? 'selected ' : '') + (dt === today ? 'today' : '')} onClick={() => D(dt)}>{i + 1}{day && <i className={day.closed ? 's2' : 's1'} />}{m.digital.bookings?.some(b=>b.day===dt&&b.state!=='Cancelada')&&<CalendarCheck size={13}/>}{m.tasks[dt] && <NotebookPen size={14} />}</button>;
              })}</div><small>Verde · Caja cerrada　 Naranja · Caja abierta</small></section>
 <section className="panel"><h3>{fmt(date)}</h3>{m.days[date] ? <><Row title="Ventas" value={money(m.days[date].sales+m.days[date].pending)} /><Row title="Cobrado" value={money(m.days[date].sales)} /><Row title="Por cobrar" value={money(m.days[date].pending)} /><Row title="Pedidos" value={m.days[date].qty} /><button onClick={() => showDay(date)}>Ver jornada</button></> : <p>Sin jornada registrada</p>}<form key={date} onSubmit={on(v => save({
              ...v,
              action: 'task',
              date
            }))}><label>Horario o notas del día<textarea maxLength={250} name="note" defaultValue={m.tasks[date]} placeholder="Ej. Abrimos de 11 a 17 h" /></label>{submit('Guardar nota')}</form></section></div>}
 {page === 4 && admin && <><SearchBox value={q} set={Q} placeholder="Buscar en la carta…" /><section className="panel catalog">{m.menu.filter(x => match(x.name + x.category, q)).map(i => <button key={i.id} onClick={() => open('menu', i)}><Photo item={i} /><span className="grow">{i.name}{i.digitalId!=null?' · Web':''}<small>{i.category} · {i.active ? 'Disponible' : 'Oculto'}</small></span>{money(i.price)}<Pencil /></button>)}{!m.menu.some(x => match(x.name + x.category, q)) && <Empty>Sin coincidencias</Empty>}</section></>}
 {page === 5 && admin && <section className="panel"><div className="between"><h2>Existencias</h2><button onClick={() => open('move', 'Compra')} disabled={!opening || !m.stock.length}><ShoppingBasket />Registrar compra</button></div><p>Ajusta las cantidades tras el consumo. Las compras en efectivo suman existencias y se descuentan de caja.</p>{m.stock.map(i => <div key={i.id} className="between line"><b>{i.name}</b><span>{i.amount / 1000} {i.unit} {i.amount <= i.min && <span className="pay">Stock bajo</span>}</span><Icon label="Ajustar" onClick={() => open('stock', i)}><Pencil /></Icon></div>)}{!m.stock.length && <Empty>Agrega tu primer insumo para controlar las existencias.</Empty>}</section>}
 {page===6&&admin&&<Reports m={m} d={d} today={today} showDay={showDay} download={download} call={call}/>}
 {page===7&&admin&&<section className="panel team">
 <div className="between"><h2>Accesos del equipo</h2><span className="pill s2">{m.users.length+1} {m.users.length?'personas':'persona'}</span></div>
 <p>Agrega a cada trabajador con su correo personal, su puesto y un PIN inicial. Para entrar, solo necesitará el enlace del sistema y esos datos.</p>
 <div className="teamrow"><span className="avatar"><ShieldCheck/></span><div className="grow"><b>Administración principal</b><small>{m.email}</small></div><span className="pill s2">Administrador</span>{data.login===m.email&&<button onClick={()=>open('pin')}><KeyRound/>Cambiar PIN</button>}</div>
 {m.users.map(u=><div className="teamrow" key={u.email}><span className="avatar"><UserRound/></span><div className="grow"><b>{u.name}</b><small>{u.email}</small>{!u.ready&&<small className="red">Falta asignar PIN</small>}</div><span className="pill s1">{roles[u.role]}</span>{data.login!==u.email&&<button onClick={()=>open('user',u)}><Pencil/>Editar</button>}</div>)}
 {!m.users.length&&<div className="empty"><UserRoundPlus size={28}/>Todavía no has agregado trabajadores.</div>}
 <h3>Probar vista de trabajo</h3><div className="wrap">{roles.slice(1,3).map((r,i)=><button key={r} onClick={()=>roleChange(i+1)}><Eye/>{r}</button>)}</div></section>}
 {page === 8 && admin && <div className="split"><div className="panel"><h2>Salón de {local.name}</h2><form onSubmit={on(v => save({
              action: 'tables',
              tables: +v.tables
            }))}><Field label="Número de mesas" type="number" step="1" min="1" max="200" name="tables" val={m.tables} />{submit('Guardar ajustes')}</form><p>Lima, Perú · Soles (S/)</p></div><section className="panel"><h2>Preferencias</h2><label className="check"><input type="checkbox" checked={large} onChange={() => {
                localStorage.yafsize = String(!large);
                big(!large);
              }} />Texto más grande en este dispositivo</label>{m.demo ? <button onClick={() => open('start')}>Salir del modo de prueba</button> : <p>Estás trabajando con registros reales.</p>}</section></div>}
 </>} </div></main>
 {toast && !mod && <div className="toast" role="status">{toast}</div>}
 {mod && <Modal key={kind} wide={kind === 'order'||kind==='availability'} title={titles[kind]} close={close} error={error} busy={busy}>
 {kind==='availability'&&<Available menu={m.menu} edit={view===1?null:i=>open('portions',i)}/>}
 {kind==='portions'&&<form onSubmit={on(v=>save({action:'portions',id:f.id,left:+v.qty},'Disponibilidad actualizada',()=>open('availability')))}>
 <Field label="Porciones que todavía se pueden vender" type="number" min="0" step="1" max="9999" name="qty" val={f.left??''} placeholder="Ej. 12"/>
 <small>Cuenta solo lo que queda sin reservar. La cantidad se mantiene hasta que cocina la cambie.</small>
 {submit('Guardar cantidad')}
 <button type="button" className="red" onClick={()=>save({action:'portions',id:f.id,left:0})}>Marcar agotado</button>
 <button type="button" onClick={()=>save({action:'portions',id:f.id,left:null})}>Disponible sin límite</button></form>}
 {kind==='pin'&&<form onSubmit={on(v=>v.pin!==v.repeat?err('Los PIN no coinciden.'):save({action:'changePin',pin:v.pin}))}>
 <PinField label="Nuevo PIN"/><PinField label="Repetir PIN" name="repeat"/><small>Usa de 4 a 6 dígitos. Tendrás que volver a entrar con tu nuevo PIN.</small>{submit('Guardar y volver a entrar')}</form>}
 {kind === 'profile' && <><h3>{data.name}</h3><small>{data.login}</small><button onClick={()=>open('pin')}><KeyRound/>Cambiar mi PIN</button><button onClick={()=>leave()}><Lock/>Bloquear con PIN</button><button onClick={()=>leave(false)}><LogOut/>Cerrar sesión</button><p>{roles[role]} · {m.demo ? 'Modo de prueba' : 'Operación real'}</p>{!role && <><p>Cambia de vista para probar los permisos. Las acciones se guardan en la misma jornada.</p>{roles.slice(0,3).map((r, i) => <button key={r} className={view === i ? 'selected' : ''} onClick={() => roleChange(i)}>{r}{view === i && <Check />}</button>)}</>}<label className="check"><input type="checkbox" checked={large} onChange={() => {
            localStorage.yafsize = String(!large);
            big(!large);
          }} />Texto grande</label></>}
 {kind === 'help' && <><h3>Cómo atender una mesa</h3><p>El mesero registra platos y notas con Nuevo pedido. Cocina recibe un aviso, inicia la preparación y marca Listo. Al entregar, abre la mesa y pulsa Marcar servido.</p><p>Para cobrar, pulsa Por cobrar. Verifica el pago antes de confirmarlo. Los avisos se actualizan mientras mantengas abierta la aplicación.</p>{admin && <p>Desde Caja, registra el fondo al abrir. Al cerrar, compara el efectivo contado y los pagos digitales con lo registrado.</p>}</>}
 {kind === 'alerts' && <>{m.digital.inbox?.map(x=><Row key={x.id} title={(x.table?'Mesa '+x.table:x.channel)+' · '+x.kind} value={clock(x.at)}/>)}{events.map(e => <Row key={e.id} title={e.msg} value={clock(e.at)} />)}{!events.length && !m.digital.inbox?.length && <Empty>No hay avisos</Empty>}</>}
 {kind === 'filters' && <form onSubmit={on(v => {
        channelSet(v.channel); S(v.sort);
        T(+v.tab);
        close();
      })}><label>Tipo de pedido<Select label="Tipo de pedido" name="channel" defaultValue={channel}>{['Todos','Salón','Para llevar','Delivery'].map(c=><option key={c}>{c}</option>)}</Select></label><label>Ordenar por<Select label="Orden" name="sort" defaultValue={sort}>{['Recientes', 'Antiguos', 'Por mesa'].map(x => <option key={x}>{x}</option>)}</Select></label><label>Estado<Select label="Estado" name="tab" defaultValue={tab}>{tabs.map((x, i) => <option key={i} value={i}>{x}</option>)}</Select></label>{submit('Aplicar filtros')}<button type="button" onClick={() => jump(page)}>Restablecer</button></form>}
 {kind==='receipt'&&access&&(o&&mod.day===m.current&&mod.demo===m.demo?<><Receipt order={o}/><button onClick={()=>open('detail',o)}><ChevronLeft size={16}/>Volver al pedido</button></>:<Empty>Pedido no disponible</Empty>)}
 {kind==='archiveReceipt'&&admin&&<Receipt order={f}/>}
 {kind === 'detail' && o && <><div className="between"><Status o={o} /><span>{clock(o.at)}</span></div> {!kitchen&&o.address&&<div className="note">{o.address}{o.phone&&<div>Tel. {o.phone}</div>}</div>}<Items o={o} kitchen={kitchen} all />{o.note && <div className="note">{o.note}</div>}{access && <>{o.preferred&&<p>Prefiere {o.preferred}</p>}{o.parts?.map((x,i)=><Row key={i} title={x.method+' · '+clock(x.at)} value={money(x.amount)}/>)}{o.channel==='Delivery'&&o.status<3&&m.digital.plan==='Premium'&&<label>Repartidor<select value={o.driver||''} onChange={e=>save({action:'assign',id:o.id,driver:e.target.value},'Repartidor asignado')}><option disabled value="">Seleccionar</option>{(m.digital.drivers||m.users.filter(x=>x.role===3)).map(x=><option key={x.email} value={x.email}>{x.name}</option>)}</select></label>}<Row title={'Total · ' + (o.paid || 'Por cobrar')} value={money(total(o))} />{o.paid && <small>{o.ref} · Registrado por {o.cashier || o.who}</small>}<button onClick={()=>open('receipt',o)}><ReceiptText/>Ver boleta de prueba</button></>}
 {opening && <>{o.status < 3 && (view !== 1 || o.status === 2) && next(o)}
 {access && !o.paid && <><button onClick={() => open('pay', o)}><HandCoins />Cobrar {money(remaining(o))}</button>{!o.webId&&!collected(o)&&(admin || o.status < 2) && <button onClick={() => open('order', o)}><Pencil />Modificar pedido</button>}{!collected(o)&&(admin || o.status === 0) && <button className="red" onClick={() => open('delete', o)}><Trash2 />Eliminar pedido</button>}</>}{admin && !!collected(o) && <button onClick={() => open('refund', o)}>Registrar devolución</button>}</>}</>}
 {['detail', 'pay', 'refund', 'delete'].includes(kind) && !o && <Empty>Pedido no disponible</Empty>}
 {kind === 'order' && <Editor f={f} m={m} save={save} />}
 {kind === 'pay' && o && <Payment request={mod.request} split={m.digital.plan!=="Basic"} key={o.id+"-"+remaining(o)} o={o} save={save} call={call} demo={m.demo} />}
 {(kind === 'delete' || kind === 'refund') && o && <form onSubmit={on(v => save({
        action: kind,
        id: o.id,
        ...v
      }))}><p>{table(o)} · {code(o)} · {money(total(o))}</p><p>{kind === 'delete' ? 'El pedido saldrá del visor y quedará registrado en el historial.' : 'Confirma solo si ya devolviste el dinero por ' + (o.paid||'abonos') + ' · '+money(collected(o))+ '. El pedido volverá a estar por cobrar.'}</p><Field name="reason" label="Motivo" />{submit(titles[kind], true)}</form>}
 {kind === 'open' && <form onSubmit={on(v => save({
        action: 'open',
        amount: cents(v.amount)
      }))}><h3>{fmt(today)}</h3><Field name="amount" type="number" label="Fondo inicial en efectivo (S/)" val={0} />{submit('Abrir caja')}</form>}
 {kind === 'start' && <><p>La caja real empieza sin pedidos, movimientos ni insumos de prueba. Se conservarán la carta, los accesos, las notas y los ajustes.</p><p>Revisa los precios de ejemplo antes de vender. Este cambio es definitivo.</p><button className="primary" onClick={() => save({
          action: 'start'
        }, 'Modo real activado', () => jump(2))}>Activar operación real</button><button onClick={close}>Continuar practicando</button></>}
 {kind === 'close' && <Closing d={d} save={save} close={close} />}
 {kind === 'history' && history(past)}
 {kind === 'menu' && <form onSubmit={on(v => save({
        action: 'menu',
        id: f?.id,
        ...v,
        price: cents(v.price),
        active: !!v.active
      }))}><Field label="Nombre" name="name" val={f?.name} maxLength={50} /><Field label="Categoría" name="category" val={f?.category || 'Platos'} maxLength={30} /><Field label="Precio (S/)" name="price" type="number" min=".01" max="10000" val={f ? f.price / 100 : ''} /><label className="check"><input type="checkbox" name="active" defaultChecked={f?.active ?? true} />Disponible en la carta</label>{submit('Guardar producto')}</form>}
 {kind === 'stock' && <form onSubmit={on(v => save({
        action: 'stock',
        id: f?.id,
        ...v,
        amount: cents(v.amount, 1000),
        min: cents(v.min, 1000)
      }))}><Field label="Insumo" name="name" val={f?.name} /><Field label="Unidad" name="unit" val={f?.unit || 'kg'} /><Field label="Cantidad actual" name="amount" type="number" step=".001" val={f ? f.amount / 1000 : 0} /><Field label="Avisar al llegar a" name="min" type="number" step=".001" val={f ? f.min / 1000 : 0} />{submit('Guardar existencias')}</form>}
 {kind === 'move' && (f === 'Compra' && !m.stock.length ? <><p>Agrega un insumo en Inventario antes de registrar una compra.</p><button onClick={() => jump(5)}>Ir a inventario</button></> : <form onSubmit={on(v => save({
        action: 'move',
        type: f,
        ...v,
        id: +v.id,
        q: cents(v.q, 1000),
        amount: cents(v.amount)
      }))}>{f === 'Compra' && <><label>Insumo<Select label="Insumo" name="id">{m.stock.map(x => <option value={x.id} key={x.id}>{x.name} ({x.unit})</option>)}</Select></label><Field label="Cantidad" type="number" min=".001" step=".001" name="q" /></>}<Field label={f === 'Compra' ? 'Proveedor' : 'Concepto'} name="name" /><Field label="Monto total en efectivo (S/)" name="amount" min=".01" type="number" />{submit('Registrar movimiento')}</form>)}
 {kind === 'user' && <form onSubmit={on(v => save({
        action: 'user',edit:!!f,
        ...v,
        role: +v.role
      }))}><Field name="name" label="Nombre" maxLength={50} val={f?.name} /><Field name="email" label="Correo personal" maxLength={150} type="email" readOnly={!!f} val={f?.email} /><label>Rol<Select name="role" label="Rol" defaultValue={f?.role ?? 1}>{roles.slice(0,m.digital.plan==="Premium"||f?.role===3?4:3).map((x, i) => <option value={i} key={i}>{x}</option>)}</Select></label><PinField label={f?.ready?'Nuevo PIN (opcional)':'PIN inicial'} optional={!!f?.ready}/><small>{f?.ready?'Déjalo vacío para mantener el PIN actual.':'De 4 a 6 dígitos. Entrega el PIN en privado al trabajador.'} El registro no envía invitaciones.</small>{submit('Guardar acceso')}{f && <button type="button" className="red" onClick={() => open('remove', f)}>Retirar acceso</button>}</form>}
 {kind === 'remove' && <><p>¿Retirar el acceso de {f.name}?</p><button className="danger" onClick={() => save({
          action: 'user',
          remove: true,
          email: f.email
        })}>Retirar acceso</button></>}
 </Modal>}
 </div>;
}
function shiftMonth(month, dir) {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + dir, 1)).toISOString().slice(0, 7);
}
function Editor({
  m,
  f,
  save
}) {
  const [mode,setMode]=useState(f?.channel||'Salón')
  const available=i=>i.left==null?99:Math.min(99,i.left+(f?.items.find(x=>x.id===i.id)?.q||0))
  const [items, set] = useState(f?.items || []),
    [query, Q] = useState(''),
    [cat, C] = useState('Todo');
  function adjust(i, n) {
    const q = (items.find(x => x.id === i.id)?.q || 0) + n;
    if (q > available(m.menu.find(x=>x.id===i.id))) return;
    set((items.some(x => x.id === i.id) ? items.map(x => x.id === i.id ? {
      ...x,
      q
    } : x) : [...items, {
      ...i,
      q
    }]).filter(x => x.q > 0));
  }
  const opts = m.menu.filter(x => x.active && (cat === 'Todo' || cat === x.category) && match(x.name, query));
  return <div className="editor"><div><SearchBox value={query} set={Q} placeholder="Buscar en la carta…" /><div className="wrap cats">{['Todo', ...new Set(m.menu.map(i => i.category))].map(x => <button key={x} className={cat === x ? 'selected' : ''} onClick={() => C(x)}>{x}</button>)}</div><div className="products">{opts.map(i => <button key={i.id} disabled={(items.find(x=>x.id===i.id)?.q||0)>=available(i)} onClick={() => adjust(i, 1)}><Photo item={i} /><span>{i.name}{i.digitalId!=null?' · Web':''}<small>{money(i.price)}{i.left!=null&&(i.left?' · Quedan '+i.left:' · Agotado')}</small></span><Plus size={17} /></button>)}{!opts.length && <Empty>Sin productos</Empty>}</div></div>
 <form onSubmit={e => {
      e.preventDefault();
      const v = new FormData(e.currentTarget);
      save({
        action: 'order',
        id: f?.id,
        channel:mode, customer:v.get('customer'),address:v.get('address'),phone:v.get('phone'), table: +v.get('table'),
        items,
        note: v.get('note')
      }, f ? 'Pedido actualizado y reenviado a cocina' : 'Pedido enviado a cocina');
    }}>
 <div className="modes">{['Salón','Para llevar','Delivery'].map((c,i)=><button type="button" key={c} aria-pressed={mode===c} onClick={()=>setMode(c)}>{[<Utensils key={0}/>,<ShoppingBag key={1}/>,<Bike key={2}/>][i]}{c}</button>)}</div>
 {mode==='Salón'?<label>Mesa<Select label="Mesa"  name="table" required defaultValue={f?.table || ''}><option value="" disabled>Selecciona una mesa</option>{Array.from({
            length: Math.max(m.tables, f?.table || 0)
          }, (_, i) => <option key={i} value={i + 1}>{table({
              table: i + 1
            })}</option>)}</Select></label>:<><Field label="Nombre del cliente" name="customer" maxLength={60} val={f?.customer}/>{mode==='Delivery'&&<><Field label="Dirección de entrega" name="address" maxLength={180} val={f?.address}/><Field label="Teléfono (opcional)" type="tel" name="phone" maxLength={25} val={f?.phone} optional/></>}</>}
 <div className="basket">{!items.length && <p>Selecciona platos de la carta.</p>}{items.map(i => <div className="between line" key={i.id}><span>{i.name}{i.digitalId!=null?' · Web':''}<small>{money(i.price * i.q)}</small></span><div className="step"><Icon label={'Quitar ' + i.name} onClick={() => adjust(i, -1)}><Minus size={15} /></Icon>{i.q}<Icon label={'Añadir ' + i.name} onClick={() => adjust(i, 1)}><Plus size={15} /></Icon></div></div>)}</div>
 <label>Nota para cocina<textarea name="note" maxLength={300} defaultValue={f?.note} placeholder="Ej. Sin ají, poco limón…" /></label>
 {f && <small>Al guardar, el pedido volverá a pendiente.</small>}<Row title="Total" value={money(total({
        items
      }))} /><button className="primary" disabled={!items.length}>Enviar a cocina</button></form></div>;
}
function Payment({o,save,call,demo,split,request}) {
 const local=useLocal(),yape=local.hasYape!==false
 const [method,choose]=useState(yape?(request?.method||o.preferred||'Efectivo'):'Efectivo'),[amount,setAmount]=useState('')
 const [qr,setQR]=useState(''),[loaded,setLoaded]=useState(false),[error,setError]=useState(false)
 const [checked,confirmReceipt]=useState(false),[retry,again]=useState(0)
 const [portion,part]=useState(((request?.amount||remaining(o))/100).toFixed(2)),[extra,tipSet]=useState(request?.tip?(request.tip/100).toFixed(2):'')
 const tip=cents(extra),cash=method==='Efectivo',due=cents(portion)+tip
 useEffect(()=>{
   if(cash)return
   let active=true
   call(null,'?yape=1').then(x=>{if(active)setQR(x.qr)}).catch(()=>{if(active)setError(true)})
   return ()=>{active=false}
 },[cash,retry])
 function reset(){
   setError(false);setQR('');setLoaded(false);confirmReceipt(false)
 }
 const canPay=cash||!!(qr&&loaded&&!error&&checked)
 return <form className="collect" onSubmit={e=>{
   e.preventDefault()
   if(!canPay)return
   save({action:'pay',id:o.id,method,requestId:request?.id,partial:split,tip,amount:due,verified:!cash&&checked,ref:new FormData(e.currentTarget).get('ref')||''},'Pago registrado con '+method)
 }}>
 <Row title={table(o)+' · '+code(o)} value={money(due)}/>
 {request&&<div className="note">{request.concept} · {request.method} · {money(request.amount)} + {money(request.tip)} de propina</div>}
 {split&&<><Row title="Saldo pendiente" value={money(remaining(o))}/><label>Abono al pedido (S/)<input type="number" step="0.01" required min="0.01" max={remaining(o)/100} value={portion} onChange={e=>{part(e.target.value);confirmReceipt(false)}}/></label><label>Propina voluntaria (S/)<input type="number" step="0.01" min="0" max="1000" value={extra} onChange={e=>{tipSet(e.target.value);confirmReceipt(false)}}/></label></>}
 <div className="payMethods">{methods.filter(x=>yape||x!=='Yape').map(x=><button key={x} type="button" aria-pressed={method===x} onClick={()=>{if(method!==x){reset();choose(x)}}}>{x==='Yape'?<span className="yIcon">Y</span>:<Banknote size={20}/>}{x}</button>)}</div>
 {cash?<><Field type="number" name="received" optional label="Efectivo recibido (S/)" min={due/100} placeholder={(due/100).toFixed(2)} value={amount} onChange={e=>setAmount(e.target.value)}/><Row title="Vuelto" value={money(Math.max(cents(amount)-due,0))}/></>:<>
 <section className="yapePanel" aria-label="Cobro con Yape">
 <strong>Escanea con Yape</strong><b>{money(due)}</b>
 {error?<div role="alert">No se pudo cargar el QR.<button type="button" onClick={()=>{reset();again(n=>n+1)}}>Reintentar</button></div>:<>
 {!loaded&&<span role="status">Cargando QR…</span>}
 {qr&&<img width="260" height="260" src={qr} alt={"QR de Yape de "+local.name} onLoad={()=>setLoaded(true)} onError={()=>setError(true)}/>}</>}
 <span>{local.slug==='yafrank'?'Frank Alexander Poma Magan':local.name}</span>
 </section>
 {demo&&<small className="trialWarning">Modo de prueba · Este QR recibe dinero real.</small>}
 <Field name="ref" optional label="N.º de operación (opcional)" maxLength={60}/>
 <label className="check payCheck"><input required type="checkbox" disabled={!loaded||error} checked={checked} onChange={e=>confirmReceipt(e.target.checked)}/>Ya verifiqué el abono de {money(due)} en Yape</label>
 </>}
 <button className="primary" disabled={!canPay}>{cash?'Confirmar cobro de '+money(due):cents(portion)<remaining(o)?'Registrar abono':'Marcar como pagado'}</button>
 </form>
}
function Closing({
  d,
  save,
  close
}) {
  const methods=closingMethods(d), [values, V] = useState(()=>methods.map(()=>'')),
    s = summary(d),
    pending = d.orders.filter(o => !o.deleted && (!o.paid || o.status !== 3));
  if (pending.length) return <><p>Completa estos pedidos antes de cerrar la caja.</p>{pending.map(o => <Row key={o.id} title={table(o) + ' · ' + code(o)} value={[o.status !== 3 && 'Sin servir', !o.paid && 'Por cobrar'].filter(Boolean).join(' · ')} />)}<button onClick={close}>Entendido</button></>;
  const diff = sum(values, x => cents(x)) - sum(s.expected, x => x);
  return <form onSubmit={e => {
    e.preventDefault();
    save({
      action: 'close',
      counts: values.map(x => cents(x)),
      note: new FormData(e.currentTarget).get('note')
    }, 'Jornada cerrada');
  }}><p>Cuenta el efectivo con el fondo inicial y revisa los abonos de hoy.</p>{methods.map((x, i) => <Field type="number" key={x} label={x + ' (S/) · Esperado ' + money(s.expected[i])} value={values[i]} onChange={e => V(values.map((v, j) => i === j ? e.target.value : v))} />)}
 {values.every(Boolean) && <Row title={diff < 0 ? 'Faltante' : diff ? 'Sobrante' : 'Cuadre correcto'} value={money(Math.abs(diff))} />}<label>Observaciones<textarea name="note" required={!!diff} maxLength={300} /></label><small>El cierre es definitivo para esta fecha.</small><button className="primary">Confirmar cierre de caja</button></form>;
}

  function Brand(){
    const b=useLocal()
    if(b.custom)return <div className="brand local-brand">{b.logo?<img src={b.logo} alt=""/>:<Utensils/>}<div>{b.name}<small>{b.type}</small></div></div>
    return <div className="brand"><svg viewBox="0 0 56 52" width="48" aria-hidden><path fill="currentColor" d={fish} /><circle cx="42" cy="19" r="2.6" fill="white" /><path d={waves} stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" fill="none" /></svg><div>YAFRANK<small>CEVICHERÍA</small></div></div>;}
function Available({menu,edit}){
 const [q,Q]=useState('')
 const items=menu.filter(i=>i.active&&match(i.name,q)).sort((a,b)=>(a.left??Infinity)-(b.left??Infinity))
 return <><SearchBox value={q} set={Q} placeholder="Buscar plato…"/><div className="avail">{items.map(i=><button key={i.id} disabled={!edit} onClick={()=>edit(i)}><Photo item={i}/><span>{i.name}<small className={i.left===0?'red':''}>{i.left==null?'Disponible':i.left===0?'Agotado':i.left+' disponibles'}</small></span>{edit&&<Pencil/>}</button>)}{!items.length&&<Empty>Sin productos</Empty>}</div></>
}
function PinField({name='pin',label,optional=false}){
 return <Field label={label} name={name} type="password" autoComplete="new-password" inputMode="numeric" pattern="[0-9]{4,6}" minLength={4} maxLength={6} optional={optional} placeholder="4 a 6 dígitos"/>
}
function Keypad({profile,onEnter,back}){
 const local=useLocal()
 const [pin,set]=useState(''),[error,fail]=useState(''),[busy,wait]=useState(false)
 const input=useRef(null)
 async function unlock(e){
   e.preventDefault()
   if(busy||pin.length<4)return
   wait(true);fail('')
   try{
     const res=await fetch('/api/erp',{method:'POST',headers:{'x-local':local.slug,'Content-Type':'application/json'},body:JSON.stringify({action:'unlock',email:profile.email,pin})})
     const body=await res.json()
     if(body.proof){onEnter(body.proof);return}
     set('');fail(body.error||'No se pudo entrar.');input.current?.focus()
   }catch{fail('Revisa tu conexión y vuelve a intentarlo.')}
   finally{wait(false)}
 }
 return <form className="keyform" onSubmit={unlock}>
 <h1>Ingresa tu PIN</h1><small>{profile.email}</small>
 <input type="password" ref={input} aria-label="PIN de acceso" inputMode="numeric" autoComplete="off" pattern="[0-9]{4,6}" autoFocus maxLength={6} placeholder="• • • •" value={pin} onChange={e=>{set(e.target.value.replace(/\D/g,'').slice(0,6));fail('')}}/>
 {error&&<div role="alert" className="error">{error}</div>}
 <div className="keypad">{[1,2,3,4,5,6,7,8,9,'Borrar',0].map(k=><button key={k} type="button" aria-label={String(k)} disabled={busy} onClick={()=>{fail('');set(k==='Borrar'?pin.slice(0,-1):(pin+k).slice(0,6))}}>{k==='Borrar'?<Delete/>:k}</button>)}
 <button className="primary" disabled={pin.length<4||busy}>{busy?'…':'Entrar'}</button></div>
 <button type="button" disabled={busy} className="back" onClick={back}>Cambiar correo</button></form>
}
export default function App({platform=false}){
 const local=useLocal()
 const [email,setEmail]=useState(''),[proof,enter]=useState(''),[step,to]=useState(false)
 const exit=(remember=false)=>{enter('');to(remember);if(!remember)setEmail('')}
 if(proof)return <Dashboard platform={platform} proof={proof} exit={exit}/>
 return <div className="gate"><div className="hero" role="img" aria-label={local.name} style={local.custom?{background:local.cover?`linear-gradient(#0008,transparent),url(${local.cover}) center/cover`:"linear-gradient(125deg,var(--deep),var(--primary))"}:undefined}><Brand/></div>
 <section><div className="login">{step?<Keypad profile={{email}} onEnter={enter} back={()=>to(false)}/>:<>
 <div className="key"><ShieldCheck/></div>
 <h1>{platform?'Superadministrador':'Acceso del equipo'}</h1><p>{platform?'Ingresa con la cuenta titular para gestionar tus restaurantes.':'Ingresa con el correo personal que registraste en '+local.name+'.'}</p>
 <form className="emailLogin" onSubmit={e=>{e.preventDefault();setEmail(email.trim().toLowerCase());to(true)}}>
 <label>Correo personal<input name="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={150} value={email} onChange={e=>setEmail(e.target.value)} placeholder="nombre@correo.com" required/></label>
 <button className="primary">Continuar<ChevronRight size={18}/></button></form>
 </>}</div></section></div>
}
