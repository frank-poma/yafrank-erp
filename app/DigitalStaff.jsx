'use client'
import {useState,useEffect} from 'react'
import {money,clock,remaining} from './model.js'
import {useLocal} from './Local'
import {pathFor,features} from './brand'
import {plans,survey} from './digital.js'
import {BellRing,QrCode,ArrowUpRight} from 'lucide-react'
import './digital-staff.css'
function QR({code,n,save}){
 const local=useLocal()
 const [png,set]=useState('')
 const link=typeof window==='undefined'?'':location.origin+pathFor(local.slug)+'/carta?mesa='+code
 useEffect(()=>{let live=true;set('');import('qrcode').then(q=>q.default.toDataURL(link,{width:600,margin:4})).then(x=>live&&set(x));return()=>{live=false}},[link])
 return <div className="ystack"><h3>{local.name} · Mesa {n}</h3>{png&&<img alt={'Mesa '+n} width="192" src={png}/>}
 <div className="wrap"><a href={link} target="_blank" rel="noreferrer">Abrir carta ↗</a>{png&&<a href={png} download={local.slug+'-mesa-'+n+'.png'}>Descargar QR</a>}
 <button onClick={()=>{if(confirm('¿Invalidar el QR impreso de esta mesa?'))save({action:'codes',table:n},'QR renovado')}}>Renovar QR</button></div></div>
}
function Settings({m,save}){
 const local=useLocal()
 const {plan,codes,settings:s}=m.digital
 const [n,choose]=useState(1),[zones,set]=useState(s.zones)
 return <section className="panel ystaff">
 <div className="between"><h2>Planes de la carta digital</h2><a href={pathFor(local.slug)+'/carta'} target="_blank">Ver carta <ArrowUpRight size={15}/></a></div>
 <p>Plan asignado por el superadministrador. Solicita al titular cualquier cambio.</p>
 <div className="yplans">{plans.map((x,i)=><div key={x} className={x===plan?'ycurrent':''}><h3>{x}{x===plan?' · Activo':''}</h3><p>{features[i]}</p></div>)}</div>
 {plan!=='Basic'&&<><h3><QrCode size={18}/> Acceso por mesa</h3>
 <p>Agrega una cuenta de Mesero en Equipo. Solo ese rol recibe solicitudes. En Carta, los platos del menú digital llevan la etiqueta «Web».</p>
 {codes.length<m.tables&&<button className="primary" onClick={()=>save({action:'codes'},'Códigos generados')}>Generar QR para las mesas</button>}
 {!!codes.length&&<><label>Mesa <select value={n} onChange={e=>choose(+e.target.value)}>{codes.map((x,i)=><option value={i+1} key={x}>{i+1}</option>)}</select></label>
 {codes[n-1]&&<QR code={codes[n-1]} n={n} save={save}/>}</>}</>}
 {plan==='Premium'&&<details><summary>Delivery, promociones y Club {local.name}</summary>
 <form onSubmit={e=>{e.preventDefault();const v=Object.fromEntries(new FormData(e.currentTarget));save({action:'plans',plan,settings:{...Object.fromEntries(Object.entries(v).map(([k,x])=>[k,['promo','drink'].includes(k)?x:Number(x)])),zones}},'Configuración guardada')}}>
 <h3>Zonas de reparto</h3><p>Agrega una zona y su tarifa en soles para habilitar el delivery. Sin zonas se ofrece recojo.</p>
 {zones.map((z,i)=><div className="wrap" key={i}><input aria-label="Zona" placeholder="Zona" required maxLength={35} value={z.name} onChange={e=>set(zones.map((x,j)=>i===j?{...x,name:e.target.value}:x))}/><label>Tarifa S/ <input type="number" min="0" step="0.01" required key={zones.length} defaultValue={z.fee/100} onChange={e=>set(zones.map((x,j)=>i===j?{...x,fee:Math.round(e.target.value*100)}:x))}/></label><button type="button" onClick={()=>set(zones.filter((_,j)=>j!==i))}>Quitar zona</button></div>)}
 {zones.length<12&&<button type="button" onClick={()=>set([...zones,{name:'',fee:0}])}>Añadir zona</button>}
 <div className="yfields">{[['minutes','Minutos estimados',5,180],['capacity','Personas por mesa',1,20],['promo','Anuncio de promoción'],['offer','Descuento general (%)',0,80],['fifth','Quinta visita (%)',1,90],['drink','Bebida de cumpleaños'],['redeem','Puntos para canje',1,10000],['referral','Bono por referido',0,100]].map(([k,title,min,max])=><label key={k}>{title}<input type={max?'number':'text'} min={min} max={max} maxLength={k==='drink'?25:140} required={k!=='promo'} defaultValue={s[k]} name={k}/></label>)}</div><button className="primary">Guardar configuración</button></form></details>}
 </section>
}
export function DigitalStaff({page,m,role,save,orders,open}){
 const {inbox,plan,bookings,reviews}=m.digital
 if(role===1&&page===0&&plan!=='Basic')return <section className="panel ystaff">
 <h2><BellRing size={19}/> Atención desde la carta · {inbox.length}</h2>
 {!inbox.length&&<small>Sin solicitudes pendientes</small>}
 {inbox.map(x=>{const o=orders.find(o=>o.id===x.orderRef&&!o.paid)
 return <div className="yticket" key={x.id}><strong>{x.table?'Mesa '+x.table:x.channel} · {x.kind} {x.orderRef?'#'+x.orderRef:''} · {clock(x.at)}</strong>
 {x.when&&<b>Programado · {x.when}</b>}
 {x.draft&&<><div>{x.items.map(i=>i.q+' × '+i.name).join(' · ')} · <b>{money(x.total)}</b></div><div>{[x.draft.note,x.draft.customer,x.draft.phone,x.draft.address,x.reward].filter(Boolean).join(' · ')}</div></>}
 {x.method&&<div>{x.method} {x.amount?money(x.amount)+' + propina '+money(x.tip)+' · '+x.concept:''}</div>}
 <div className="wrap">{o&&<button onClick={()=>open('pay',o,x)}>Cobrar #{o.id} · saldo {money(remaining(o))}</button>}
 <button className="primary" onClick={()=>save({action:'respond',id:x.id},x.draft?'Enviado a cocina':'Solicitud atendida')}>{x.draft?'Aceptar y enviar a cocina':'Marcar atendido'}</button>
 <button onClick={()=>{if(confirm('¿Rechazar esta solicitud?'))save({action:'respond',id:x.id,reject:true},'Solicitud rechazada')}}>Rechazar</button></div></div>})}</section>
 if(role!==0)return null
 if(page===8)return <Settings m={m} save={save}/>
 if(page===3&&(plan==='Premium'||bookings.length))return <section className="panel ystaff"><h2>Reservas · {bookings.filter(b=>b.state==='Por confirmar').length} por confirmar</h2>
 {!bookings.length&&<p>Aún no hay reservas.</p>}{[...bookings].sort((a,b)=>(a.day+a.time).localeCompare(b.day+b.time)).map(x=><div key={x.id} className="yticket"><b>{x.day} · {x.time} · Mesa {x.table} · {x.state}</b>{x.customer} · {x.phone} · {x.people} personas · {x.note}
 <div className="wrap">{['Confirmada','Cancelada'].filter(state=>x.state!=='Cancelada'&&state!==x.state).map(state=><button key={state} onClick={()=>save({action:'booking',id:x.id,state},'Reserva actualizada')}>{state==='Confirmada'?'Confirmar':'Cancelar reserva'}</button>)}</div></div>)}</section>
 if(page===6&&plan==='Premium'){
 const avg=(xs,i)=>(xs.reduce((s,x)=>s+x.scores[i],0)/xs.length).toFixed(1)
 return <section className="panel ystaff"><h2>Experiencia · {reviews.length} encuestas</h2>{!!reviews.length&&<>
 {survey.map((s,i)=><div key={i}>{s} · {avg(reviews,i)}/5 <progress value={avg(reviews,i)} max="5"/></div>)}
 <h3>Valoración general por día</h3>{[...new Set(reviews.map(r=>r.day))].slice(0,7).map(day=><div key={day}>{day} · {avg(reviews.filter(r=>r.day===day),4)} / 5</div>)}
 {reviews.filter(r=>r.comment).slice(0,10).map((r,i)=><p key={i}>{r.day} · {r.comment}</p>)}</>}</section>
 }
}
export function Driver({orders,save}){
 return <section className="panel ystaff"><h2>Mis entregas</h2>{!orders.length&&<p>Sin entregas asignadas.</p>}{orders.map(o=><div className="yticket" key={o.id}><b>#{o.id} · {o.customer}</b>{o.address} · {o.phone}
 <button disabled={o.status!==2} onClick={()=>save({action:'route',id:o.id},'Reparto actualizado')}>{o.status!==2?'En cocina':o.route?'Confirmar entrega':'Salir a reparto'}</button></div>)}</section>
}

