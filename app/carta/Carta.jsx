'use client'
import {useState,useEffect,useRef} from 'react'
import {ConciergeBell,Utensils,ReceiptText,Wallet,ShoppingBag,Plus,Minus,Heart,CalendarDays,Star,Search,X,Volume2,Check,Accessibility,History,ChevronRight,Sparkles,MapPin,Clock3,BookOpen,ArrowRight,MessageCircle} from 'lucide-react'
import {useLocal} from "../Local"
import {pathFor} from "../brand"
import {dishes,categories as classic,basket,soles as money,orderLink,whatsapp} from '../catalog.js'
import {requests,survey} from '../digital.js'
import './carta.css'
const ingles=['Fish ceviche','Mixed ceviche','Seafood duo','Fish causa','Prawn causa','Ceviche causa','Seafood trio','Crispy fried fish','Fish stew']
const desc=['Fish cured in lime, red onion, corn and sweet potato.','Fish and seafood with lime, red onion, corn and sweet potato.','Ceviche and crispy fried fish.','Layers of yellow potato with a fish filling.','Yellow potato layered with prawns.','Yellow potato topped with fish ceviche.','Ceviche, crispy fried fish and causa.','Crispy fish with fries and onion salsa.','Fish simmered with tomatoes and onions.']
const groups=['All','Ceviche','Causa','Combos','Hot dishes']
const operations=['Call the waiter','Request cutlery','Ask for the bill','Request payment']
const icons=[ConciergeBell,Utensils,ReceiptText,Wallet]
const readForm=e=>Object.fromEntries(new FormData(e.currentTarget))
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const cents=x=>Math.round(+x*100)
function Panel({children,close,title,error}){
 const r=useRef()
 useEffect(()=>{const d=r.current;d.showModal();return()=>d.close()},[])
 return <dialog ref={r} aria-label={title} onCancel={close} onClick={e=>{if(e.target===r.currentTarget)close()}}><section><header><h2>{title}</h2><button aria-label="Cerrar / Close" onClick={close}><X/></button></header>{children}{error&&<p role="alert" className="warning">{error}</p>}</section></dialog>
}
function Step({item,n,change}){
 return <div className="count"><button aria-label={'− '+item.name} onClick={()=>change(item,-1)}><Minus/></button><b>{n}</b><button aria-label={'+ '+item.name} disabled={n>=Math.min(20,item.left??20)} onClick={()=>change(item,1)}><Plus/></button></div>
}
function Split({x,post,busy,t}){
 const b=useLocal()
 const [type,set]=useState('full'),[n,divide]=useState(2),[own,select]=useState({}),[tip,add]=useState('')
 const portion=Math.ceil((x?.balance||0)/n),selected=x?.items.filter(i=>own[i.id])||[]
 const amount=!x?0:type==='full'?x.balance:type==='parts'?portion:selected.reduce((v,i)=>v+i.price*own[i.id],0)
 const concept=type==='full'?'Saldo':type==='parts'?'1 de '+n:selected.map(i=>own[i.id]+' × '+i.name).join(', ')
 return <form onSubmit={e=>{e.preventDefault();post({action:'service',kind:requests[3],id:x?.id,amount,concept,tip:cents(tip),method:readForm(e).method})}}>
 {x&&<><strong>#{x.order} · {t('Saldo','Balance')} {money(x.balance)}</strong>
 <select aria-label="División" value={type} onChange={e=>set(e.target.value)}><option value="full">{t('Todo el saldo','Full balance')}</option><option value="parts">{t('Partes iguales','Equal shares')}</option><option value="items">{t('Solo mis platos','Only my dishes')}</option></select>
 {type==='parts'&&<><label>{t('Personas','People')}<select value={n} onChange={e=>divide(+e.target.value)}>{Array.from({length:19},(_,i)=><option key={i}>{i+2}</option>)}</select></label><small>{t('Una parte ahora. La última cubre el saldo exacto.','One share now. The last covers the remaining balance.')}</small></>}
 {type==='items'&&x.items.map(i=><label key={i.id}>{i.name} · {money(i.price)}<select value={own[i.id]||0} onChange={e=>select({...own,[i.id]:+e.target.value})}>{Array.from({length:i.q+1},(_,j)=><option key={j}>{j}</option>)}</select></label>)}
 <label>{t('Propina voluntaria (S/)','Optional tip (S/)')}<input type="number" value={tip} onChange={e=>add(e.target.value)} min="0" max="1000" step="0.01" placeholder="0.00"/></label></>}
 <select name="method" aria-label="Pago">{b.hasYape!==false&&<option>Yape</option>}<option value="Efectivo">{t('Efectivo','Cash')}</option></select>
 <p>{t('El mesero verificará el pago antes de descontarlo.','The waiter will verify payment before applying it.')}</p>
 <button className="cta" disabled={busy||!!x&&(!amount||amount>x.balance)}>{t('Solicitar pago','Request payment')} {x&&money(amount+cents(tip))}</button></form>
}
export default function Carta(){
 const b=useLocal(),own=b.slug!=='yafrank',prefix=own?'ym-'+b.slug+'-':'ym-'
 const [intent,intend]=useState(null)
 const [data,set]=useState({menu:own?[]:dishes,mine:[],bookings:[],times:[]}),[modal,show]=useState(''),[error,err]=useState(''),[offline,off]=useState(false),[busy,wait]=useState(false)
 const [qty,cartSet]=useState({}),[note,write]=useState(''),[q,search]=useState(''),[cat,pick]=useState(0),[fav,like]=useState([]),[opts,tune]=useState({}),[last,repeat]=useState({}),[filter,fit]=useState({}),[date,day]=useState(''),[scheduled,later]=useState(false),[channel,mode]=useState('Para llevar'),[zone,area]=useState(''),[reward,redeem]=useState(''),[focus,select]=useState(null),[install,promptInstall]=useState(null)
 const client=useRef({}),serial=useRef(0),lock=useRef(false)
 const categories=own?['Todos',...new Set(data.menu.map(i=>i.type))]:classic
 const en=opts.en,t=(es,eng)=>en?eng:es,table=data.table,premium=data.plan==='Premium',plus=premium||data.plan==='Plus',s=data.settings,me=data.club
 const menu=data.menu.map(i=>own?i:({...i,name:t(i.name,ingles[i.id]),detail:t(i.detail,desc[i.id])}))
 const cart=basket(qty,menu),pending=data.mine.filter(x=>x.balance&&x.table===table&&x.order&&!x.deleted),bill=pending.find(x=>x.id===focus)||pending[0]
 const fee=!table&&channel==='Delivery'?s?.zones.find(x=>x.name===zone)?.fee||0:0
 const discount=reward==='Canje'?cart.lines[0]?.price||0:Math.floor(cart.total*(reward==='Visita'?s?.fifth:reward?0:s?.offer||0)/100)
 const total=cart.total+fee-discount
 const saved=(key,obj)=>{try{localStorage.setItem(prefix+key,JSON.stringify(obj))}catch{}}
 const change=(d,v)=>{cartSet({...qty,[d.id]:Math.max(0,Math.min(20,d.left??20,(cart.lines.find(x=>x.id===d.id)?.q||0)+v))});redeem('')}
 const go=(id='')=>{err('');show(id);if(typeof speechSynthesis!=='undefined')speechSynthesis.cancel()}
 async function load(body){
  const n=++serial.current
  const r=await fetch('/api/mesa?date='+(date||''),{method:body?'POST':'GET',headers:{...client.current,'content-type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store'})
  const json=await r.json()
  if(!r.ok)throw Error(json.error)
  if(n===serial.current){set(json);off(false)}
 }
 useEffect(()=>{
  const code=new URLSearchParams(location.search).get('mesa')||''
  let id=crypto.randomUUID()
  try{
   const get=(k,f)=>JSON.parse(localStorage.getItem(prefix+k))??f
   id=get('id',id);saved('id',id);like(get('fav',[]));tune(get('opts',{}));repeat(get('last',{}))
  }catch{}
  client.current={'x-local':b.slug,'x-guest':id,'x-table':/^[a-f0-9-]{36}$/.test(code)?code:code?'invalid':''}
  if(!own&&'serviceWorker' in navigator)navigator.serviceWorker.register('/carta-sw.js',{scope:'/carta'}).catch(()=>{})
  const fn=e=>{e.preventDefault();promptInstall(e)}
  window.addEventListener('beforeinstallprompt',fn);return()=>window.removeEventListener('beforeinstallprompt',fn)
 },[])
 useEffect(()=>{
  function poll(){if(!lock.current&&!document.hidden)load().catch(()=>off(true))}
  poll();const timer=setInterval(poll,5500);document.addEventListener('visibilitychange',poll)
  return()=>{clearInterval(timer);document.removeEventListener('visibilitychange',poll)}
 },[date])
 async function post(body,next='history'){
  if(lock.current)return
  lock.current=true;wait(true);err('')
  try{await load(body)
   if(body.action==='send'){repeat(qty);saved('last',qty);cartSet({});write('');redeem('')}
   go(next)
  }catch(e){err(e.message||'Sin conexión')}finally{wait(false);lock.current=false}
 }
 function settings(k){const v={...opts,[k]:!opts[k]};tune(v);saved('opts',v)}
 function toggle(i){const v=fav.includes(i)?fav.filter(x=>x!==i):[...fav,i];like(v);saved('fav',v)}
 function speak(str){
  if(!window.speechSynthesis){err('Lectura no disponible en este equipo.');return}
  speechSynthesis.cancel();const voice=new SpeechSynthesisUtterance(str);voice.lang=t('es-PE','en-US');speechSynthesis.speak(voice)
 }
 const dish=menu.find(i=>i.id===focus),valid=!!data.plan&&!offline
 const isClosed=!data.open||!data.waiter||!valid
 const visible=menu.filter(i=>(cat===0||cat===categories.length&&fav.includes(i.id)||i.type===categories[cat])&&normalize(i.name+' '+i.detail).includes(normalize(q))&&(!filter.budget||i.price<=cents(filter.budget))&&(!filter.fish||![1,4].includes(i.id))&&(!filter.hot||i.type==='Calientes')&&(!filter.fresh||i.left!==0))
 const service=i=>{if(i===3){select(null);go('pay')}else post({action:'service',kind:requests[i]})}
 const titles={dish:dish?.name,cart:t('Mi pedido','My order'),help:t('Atención en mesa','Table service'),pay:t('Solicitar el pago','Request payment'),history:t('Mi actividad','My activity'),book:t('Reservar mesa','Reserve a table'),club:'Club '+b.name,options:t('Preferencias','Preferences'),match:t('Encuentra tu plato','Find your dish'),rate:t('¿Cómo te fue?','How was it?')}
 const contact=<><label>{t('Nombre','Name')}<input required name="customer" maxLength="60" autoComplete="name"/></label><label>{t('Teléfono','Phone')}<input required name="phone" maxLength="18" type="tel" autoComplete="tel"/></label></>
 const when=(booking)=><div className="pair"><label>{t('Fecha','Date')}<input required type="date" min={data.today} value={date||data.today||''} onChange={e=>day(e.target.value)} name="day"/></label>
 <label>{t('Hora','Time')}<select required name="time" key={date}><option value="">{t('Elegir','Select')}</option>{(booking?data.times:data.scheduled||[]).map(x=><option key={x}>{x}</option>)}</select></label></div>
 const alert=!valid?offline?t('Sin conexión. Volveremos a intentar.','Offline. Retrying…'):'' :client.current['x-table']&&!table?t('QR no vigente. Vuelve a escanear la mesa.','Invalid QR. Scan again.'):data.demo?t('Modo de prueba · Los pedidos son de demostración.','Demo mode · Test orders only.'):''
 const chooseFav=i=><button className="heart" aria-label={t('Favorito ','Favorite ')+i.name} aria-pressed={fav.includes(i.id)} onClick={()=>toggle(i.id)}><Heart fill={fav.includes(i.id)?'currentColor':'none'}/></button>
 const activity=data.mine.length+data.bookings.length
 const options=[['en','English / Español'],['large',t('Letra grande','Large text')],['contrast',t('Alto contraste','High contrast')]]
 return <main className={'ym '+(opts.large?'big ':'')+(opts.contrast?'contrast':'')} lang={t('es','en')}>
 <div className="top"><nav><a href={pathFor(b.slug)||"/"} className="logo"><img alt="" width="39" src={b.logo||(own?"/local.svg":"/favicon.svg")}/>{b.name}</a>
 <div className="tools">{plus&&<button onClick={()=>go('history')} aria-label={titles.history}><History/><span>{titles.history}</span>{!!activity&&<i/>}</button>}
 <button onClick={()=>settings('en')}>{en?'ES':'EN'}</button><button aria-label={titles.options} onClick={()=>go('options')}><Accessibility/></button></div></nav></div>
 <div className="container">
 <section className="sea" style={b.custom?{background:b.cover?`linear-gradient(90deg,#000c,#0005),url(${b.cover}) center/cover`:"linear-gradient(115deg,var(--deep),var(--button))"}:undefined}><div className="location"><MapPin size={15}/>{table?t('Mesa ','Table ')+table:b.custom?b.address:'COMAS · LIMA'}</div>
 <h1>{b.custom?t('Nuestra carta','Menu'):t('Carta marina','Seafood menu')}</h1>
 <div className="schedule"><Clock3 size={16}/>{b.custom?b.hours:t('Lun a sáb · 10 am – 5 pm','Mon to Sat · 10 am – 5 pm')}</div>
 {s&&(s.promo||s.offer>0)&&<div className="offer">{s.promo} {s.offer>0&&'−'+s.offer+'%'}</div>}</section>
 {alert&&<div className="alert" role="status">{alert}</div>}
 <div className="shortcuts">
 {table?requests.map((x,i)=>{const Icon=icons[i];return <button key={x} onClick={()=>{intend(i);i===3?service(i):go('help')}}><Icon/>{t(x,operations[i])}</button>}):<>
 {premium&&<><button onClick={()=>go('book')}><CalendarDays/>{titles.book}</button><button onClick={()=>go('club')}><Star/>Club {b.name}</button></>}
 {plus&&<button onClick={()=>go('history')}><ReceiptText/>{t('Mis pedidos','My orders')}</button>}
 <a href={whatsapp('Hola, '+b.name+'. Quisiera consultar sobre la carta.',b.phone)}><MessageCircle/>WhatsApp</a></>}
 </div>
 <div className="heading"><h2>{t('Elige tus platos','Choose your dishes')}</h2>
 <div className="finder"><label><Search/><input type="search" aria-label={t('Buscar','Search')} placeholder={t('Buscar en la carta','Search menu')} value={q} onChange={e=>search(e.target.value)}/></label>{premium&&<button className="spark" onClick={()=>go('match')} aria-label={titles.match}><Sparkles/><span>{t('Recomiéndame','Suggest')}</span></button>}</div></div>
 <div className="cats">{[...categories,...premium?['Favoritos']:[]].map((x,i)=><button key={i} aria-pressed={cat===i} onClick={()=>pick(i)}>{i===categories.length?<><Heart/>{t(x,'Favorites')}</>:t(x,own?(i?x:'All'):groups[i])}</button>)}</div>
 {!!Object.keys(filter).length&&<button onClick={()=>fit({})}>{t('Quitar preferencias','Reset preferences')} <X/></button>}
 <div className="plates">{visible.map(i=><article key={i.id}>
 <button className="picture" onClick={()=>{select(i.id);go('dish')}}>{i.src?<img alt="" src={i.src} loading={i.id>3?'lazy':'eager'}/>:<span className="blank-food"><Utensils/></span>}<strong>{i.name}</strong></button>{premium&&chooseFav(i)}
 <p>{i.detail}</p>
 <div className="price"><div><b>{money(i.price)}</b>{i.left>0&&i.left<=3&&<small>{t('Quedan ','Only ')+i.left}</small>}</div>
 {i.left===0?<small>{t('Agotado','Sold out')}</small>:qty[i.id]?<Step item={i} n={Math.min(qty[i.id],i.left??20)} change={change}/>:<button className="add" aria-label={t('Añadir ','Add ')+i.name} onClick={()=>change(i,1)}><Plus/></button>}</div>
 </article>)}</div>
 {!visible.length&&<p>{own&&!menu.length?t('Estamos preparando la carta. Consulta por WhatsApp.','Contact us on WhatsApp for today’s menu.'):t('No hay platos con esa selección.','No dishes match your selection.')}</p>}
 <footer>{b.address}<br/><a href={"tel:+51"+b.phone}>{b.phone}</a></footer>
 </div>
 <div className="dock"><div>
 {table?<button onClick={()=>{intend(null);go('help')}}><ConciergeBell/>{t('Mesero','Waiter')}</button>:<button onClick={()=>go('options')}><BookOpen/>{t('Opciones','Options')}</button>}
 <button className="cta" onClick={()=>go('cart')}><ShoppingBag/>{titles.cart} <b aria-live="polite">{cart.count}</b> {cart.count?money(cart.total):<ArrowRight/>}</button>
 </div></div>
 {modal&&<Panel key={modal} close={()=>go()} title={titles[modal]} error={error}>
 {modal==='options'&&<>{options.map(([key,label])=><button key={key} aria-pressed={!!opts[key]} onClick={()=>settings(key)}>{label} {opts[key]&&<Check/>}</button>)}
 <button onClick={()=>speak(visible.map(i=>i.name+' '+i.price/100+' soles. '+i.detail).join('. '))}><Volume2/>{t('Leer la carta','Read menu')}</button>
 {premium&&<><button onClick={()=>go('club')}>Club {b.name}</button><button onClick={()=>go('book')}>{titles.book}</button></>}
 {install?<button onClick={()=>install.prompt()}>{t('Instalar carta','Install menu')}</button>:<small>{t('Para acceso rápido, usa «Añadir a pantalla de inicio» en tu navegador.','For quick access, use Add to Home Screen.')}</small>}</>}
 {modal==='match'&&<form onSubmit={e=>{e.preventDefault();fit({...readForm(e),fresh:true});search('');pick(0);go()}}><label>{t('Presupuesto por plato (S/)','Budget per dish (S/)')}<input type="number" min="1" name="budget" defaultValue={filter.budget}/></label>{!own&&<><label><input type="checkbox" name="fish" defaultChecked={filter.fish}/>{t('Prefiero pescado sin mariscos','Prefer fish without shellfish')}</label><label><input type="checkbox" name="hot" defaultChecked={filter.hot}/>{t('Prefiero platos calientes','Prefer hot dishes')}</label></>}<button className="cta">{t('Ver sugerencias','See suggestions')}</button></form>}
 {modal==='dish'&&dish&&<>{dish.src&&<img className="heroDish" src={dish.src} alt=""/>}<strong>{money(dish.price)}</strong><p>{dish.detail}</p>
 <small>{!own&&<>{t('Posibles alérgenos','Possible allergens')} · {dish.id===4?t('Crustáceos','Shellfish'):dish.id===1?t('Pescado y mariscos','Fish and shellfish'):t('Pescado','Fish')}{[2,6,7].includes(dish.id)?t(', gluten',', gluten'):''}. </>}{t('Consulta por huevo, otros ingredientes o contaminación cruzada antes de pedir.','Ask about eggs, ingredients and cross-contact before ordering.')}</small>
 <button onClick={()=>speak(dish.name+'. '+dish.detail)}><Volume2/>{t('Escuchar','Listen')}</button>
 <form onSubmit={e=>{e.preventDefault();const v=readForm(e),line=[v.spice,v.custom].filter(Boolean).join(', ');if(line){const str=(note+' '+dish.name+' · '+line+'.').trim();if(str.length>260){err('Reduce las notas del pedido.');return}write(str)}change(dish,1);go()}}>
 <label>{t('Picante','Spice')}<select name="spice"><option value="">{t('De la casa','House style')}</option>{['Sin ají','Suave','Picante'].map((x,i)=><option key={i} value={x}>{t(x,['No chili','Mild','Hot'][i])}</option>)}</select></label>
 <input maxLength="90" name="custom" placeholder={t('Ej. sin cebolla','E.g. no onion')}/>
 <button className="cta" disabled={dish.left===0||(qty[dish.id]||0)>=Math.min(20,dish.left??20)}>{t('Añadir al pedido','Add to order')}</button></form></>}

 {modal==='cart'&&<>
 {premium&&Object.keys(last).length>0&&<button onClick={()=>{cartSet(last);redeem('');write('')}}><History/>{t('Repetir último pedido','Repeat last order')}</button>}
 {!cart.count?<p>{t('Tu pedido está vacío.','Your bag is empty.')}</p>:cart.lines.map(i=><div className="line" key={i.id}><div>{i.name}<br/><b>{money(i.price*i.q)}</b></div><Step item={i} n={i.q} change={change}/></div>)}
 <button onClick={()=>{go();pick(0);search('');fit({})}}><Plus/>{t('Añadir otro plato','Add another dish')}</button>
 {!!cart.count&&<>
 <label>{t('Indicaciones para cocina','Kitchen notes')}<textarea maxLength="260" value={note} onChange={e=>write(e.target.value)}/></label>
 {(table||premium&&!client.current['x-table'])&&<form onSubmit={e=>{e.preventDefault();post({...readForm(e),action:'send',channel,zone,note,reward,items:cart.lines.map(({id,q,price})=>({id,q,price})),expected:total})}}>
 {table?<strong>{t('Mesa ','Table ')+table}</strong>:<>
 <label>{t('Entrega','Order type')}<select value={channel} onChange={e=>mode(e.target.value)}><option value="Para llevar">{t('Recojo en local','Pickup')}</option><option disabled={!s.zones.length}>Delivery</option></select></label>
 {!s.zones.length&&<small>{t('Delivery por WhatsApp hasta habilitar las zonas.','Ask about delivery on WhatsApp.')}</small>}
 {contact}
 {channel==='Delivery'&&<><label>{t('Zona','Zone')}<select required value={zone} onChange={e=>area(e.target.value)}><option value="">—</option>{s.zones.map(z=><option key={z.name} value={z.name}>{z.name} · {money(z.fee)}</option>)}</select></label><label>{t('Dirección','Address')}<input name="address" maxLength="130" required/></label></>}
 <label>{t('Método de pago','Payment method')}<select name="method">{b.hasYape!==false&&<option>Yape</option>}<option value="Efectivo">{t('Efectivo','Cash')}</option></select></label>
 <label><input type="checkbox" checked={scheduled} onChange={e=>{later(e.target.checked);redeem('')}}/>{t('Programar mi pedido','Schedule order')}</label>{scheduled&&when(false)}
 <small>{t('Tiempo estimado','Estimated time')} · {s.minutes} min</small></>}
 {me&&(!scheduled||table)&&<label>Club {b.name}<select value={reward} onChange={e=>redeem(e.target.value)}><option value="">{t('Sin canje','No reward')}</option>{me.points>=s.redeem&&<option value="Canje">{cart.lines[0].name} · {s.redeem} pts</option>}{me.visits%5===4&&me.last!==data.today&&<option value="Visita">−{s.fifth}%</option>}{!scheduled&&me.birth===data.today.slice(5)&&me.year!==data.today.slice(0,4)&&<option value="Cumpleaños">{s.drink}</option>}</select></label>}
 {!!fee&&<div>Delivery · {money(fee)}</div>}{!!discount&&<div>{t('Descuento','Discount')} · −{money(discount)}</div>}
 <b>Total · {money(total)}</b>
 {data.demo&&<small>{alert}</small>}
 {(isClosed||(!table&&!scheduled&&!data.open))&&<small>{!data.waiter?t('Falta habilitar un mesero. Consulta por WhatsApp.','No waiter available. Contact us on WhatsApp.'):t('Caja cerrada. Consulta el horario.','Register closed. Check our hours.')}</small>}
 <button className="cta" disabled={busy||!valid||!data.waiter||!data.open&&(!!table||!scheduled)}>{t('Confirmar pedido','Confirm order')}<ChevronRight/></button>
 </form>}
 {!table&&<a className="wa" href={orderLink(cart,note,b)}>{t('Consultar por WhatsApp','Ask on WhatsApp')} · {money(cart.total)}</a>}</>}</>}
 {modal==='help'&&<><p>{t('Mesa ','Table ')+table} · {t('Solo el mesero recibe estos avisos.','Only waiters receive these requests.')}</p>
 {requests.map((r,i)=>{const Icon=icons[i];return (intent==null||intent===i)&&<button className={intent===i?'cta':''} key={i} disabled={busy||isClosed} onClick={()=>service(i)}><Icon/>{t(r,operations[i])}</button>})}
 {isClosed&&<p>{t('Atención en mesa no disponible.','Table service unavailable.')}</p>}<button onClick={()=>{go();pick(0);fit({});search('')}}><Plus/>{t('Añadir otro plato','Add another dish')}</button></>}
 {modal==='pay'&&<>{pending.length>1&&<select aria-label="Pedido" value={bill.id} onChange={e=>select(e.target.value)}>{pending.map(x=><option key={x.id} value={x.id}>#{x.order} · {money(x.balance)}</option>)}</select>}
 <Split key={bill?.id} x={bill} post={post} busy={busy||isClosed} t={t}/></>}
 {modal==='history'&&<>
 <small>{t('Actividad guardada en este navegador. Se actualiza automáticamente.','Activity for this browser. Updates automatically.')}</small>
 {!activity&&<p>{t('Aquí aparecerán tus pedidos y reservas.','Your orders and reservations will appear here.')}</p>}
 {data.bookings.map(b=><div className="record" key={b.id}><b>{t('Reserva','Booking')} · {b.day} · {b.time}</b><p>{b.people} · {b.state}</p>{b.state!=='Cancelada'&&<button disabled={busy} onClick={()=>post({action:'cancel',id:b.id})}>{t('Cancelar reserva','Cancel booking')}</button>}</div>)}
 {data.mine.map(x=><div className="record" key={x.id}>
 <strong>{x.table?t('Mesa ','Table ')+x.table:x.channel} · {x.order?'#'+x.order:x.kind==='Pedido'?t('Pedido','Order'):t(x.kind,operations[requests.indexOf(x.kind)])}</strong>
 <small>{new Date(x.at).toLocaleString('es-PE',{timeZone:'America/Lima'})} {x.when&&' · '+x.when}</small>
 <b role="status">{x.deleted?t('Anulado','Cancelled'):x.order?t(['Recibido','En preparación',x.route?'En camino':'Listo',x.table?'Servido':'Entregado'][x.status],['Received','Preparing',x.route?'On the way':'Ready','Delivered'][x.status]):t(x.state,({Pendiente:'Pending',Atendido:'Completed',Rechazado:'Rejected'})[x.state])}</b>
 {x.items&&<><p>{x.items.map(i=>i.q+' × '+t(i.name,ingles[i.digitalId])).join(' · ')}</p><strong>{money(x.total)} {x.paid?t('· Pagado','· Paid'):!x.deleted&&x.order?t('· Falta ','· Due ')+money(x.balance):''}</strong></>}
 {x.order&&x.table===table&&!!table&&!x.deleted&&!x.paid&&<button onClick={()=>{select(x.id);go('pay')}}>{t('Dividir o pagar','Split or pay')}</button>}
 {premium&&x.paid&&!x.reviewed&&<button onClick={()=>{select(x.id);go('rate')}}>{t('Calificar','Rate')}</button>}</div>)}
 <button onClick={()=>go()}>{t('Volver a la carta','Back to menu')}</button></>}
 {modal==='book'&&<form onSubmit={e=>{e.preventDefault();const v=readForm(e);post({...v,action:'reserve',people:+v.people})}}><p>{t('Turnos de una hora. El local confirma en Mi actividad.','One-hour slots. Check My activity for confirmation.')}</p>
 {when(true)}{!data.times.length&&<small>{t('Sin turnos. Elige otra fecha dentro de los próximos 30 días.','No slots. Choose another date within 30 days.')}</small>}
 <label>{t('Personas','Guests')}<input type="number" name="people" required min="1" max={s?.capacity} defaultValue="2"/></label>{contact}
 <textarea name="note" maxLength="160" placeholder={t('Solicitudes especiales','Special requests')}/>
 <button className="cta" disabled={busy||!data.times.length}>{t('Solicitar reserva','Request booking')}</button></form>}
 {modal==='club'&&s&&<><p>{t('Gana 1 punto por sol en platos. Una visita por día. Canjea el primer plato de la lista por','Earn 1 point per sol on food. One visit per day. Redeem the first dish for')} {s.redeem} pts.</p>
 <p>{t('Cada quinta visita','Every fifth visit')} · −{s.fifth}%<br/>{t('Cumpleaños','Birthday')} · {s.drink}<br/>{t('Primera compra de un referido','First referral purchase')} · +{s.referral} pts</p>
 {me?<div className="record"><h2>{me.points} pts</h2><p>{me.visits} {t('visitas','visits')}</p><b>{t('Tu código','Your code')} · {me.code}</b></div>:<form onSubmit={e=>{e.preventDefault();post({action:'join',...readForm(e)},'club')}}><label>{t('Fecha de nacimiento','Birthday')}<input required name="birth" type="date" max={data.today}/></label><label>{t('Código de referido (opcional)','Referral code (optional)')}<input name="ref" maxLength="8"/></label><button className="cta" disabled={busy}>{t('Unirme','Join')}</button></form>}
 <small>{t('Vinculado a este navegador. Si borras los datos perderás el acceso. Beneficios no acumulables.','Linked to this browser. Clearing data removes access. Offers cannot be combined.')}</small></>}
 {modal==='rate'&&<form onSubmit={e=>{e.preventDefault();const v=readForm(e);post({action:'review',id:focus,scores:survey.map((_,i)=>+v[i]),comment:v.comment})}}>
 {survey.map((x,i)=><label key={i}>{t(x,['Food','Waiter','Waiting time','Cleanliness','Overall'][i])}<select name={i} required><option value="">—</option>{[5,4,3,2,1].map(n=><option value={n} key={n}>{'★'.repeat(n)}</option>)}</select></label>)}
 <textarea placeholder={t('Comentario','Comments')} maxLength="250" name="comment"/><button disabled={busy} className="cta">{t('Enviar opinión','Send feedback')}</button></form>}
 </Panel>}
 </main>
}
