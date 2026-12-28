'use client'
import {useState,useEffect} from 'react'
import {Download,ReceiptText,Wallet,HandCoins,ChartNoAxesCombined,CalendarDays,ChevronRight} from 'lucide-react'
import {aggregate,datesFor,hours,portions} from './report'
import {ledgerMethods,money,summary} from './model'
const colors=['#078a80','#8358c8','#329cce']
const show=d=>new Date(d+'T12:00:00Z').toLocaleDateString('es-PE',{day:'numeric',month:'short',timeZone:'UTC'})
function Bars({series,hourly=false}){
 const [active,set]=useState(-1)
 const highest=Math.max(0,...series.map(x=>x.gross))
 const x=series[active]||series.find(v=>v.gross===highest)
 const limit=Math.max(100,Math.ceil(highest/100)*100)
 if(!highest)return <div className="nochart">Sin ventas en este periodo</div>
 return <div className="chart">
 <div className="plot"><div className="axis">{[1,.75,.5,.25,0].map(n=><span key={n}>{(n*limit/100).toLocaleString('es-PE',{maximumFractionDigits:2})}</span>)}</div>
 <div className="plotbars">{series.map((v,i)=>{
 const label=hourly?v.label+':00':show(v.date)
 const title=label+' · '+v.qty+' pedidos · '+money(v.gross)+' en ventas · '+money(v.collected)+' cobrados'
 return <button key={i} type="button" aria-label={title} aria-pressed={x===v} onFocus={()=>set(i)} onClick={()=>set(i)} onMouseEnter={()=>set(i)}>
 <span style={{height:v.gross/limit*100+'%'}}><b style={{height:(v.gross?v.collected/v.gross*100:0)+'%'}}/></span>
 <small>{series.length<=14||i%3===0?v.label:''}</small></button>
 })}</div></div>
 <div className="point"><b>{hourly?x.label+':00':show(x.date)}</b> · {x.qty} {x.qty===1?'pedido':'pedidos'} · {money(x.gross)} en ventas · {money(x.collected)} cobrados</div>
 </div>
}
export default function Reports({m,d,today,showDay,download,call}){
 const [range,change]=useState('14'),[month,M]=useState(today.slice(0,7)),[date,D]=useState(m.current||today)
 const days={...m.days}
 if(d)days[d.date]=summary(d)
 const dates=datesFor(range==='1'?date:today,month,range)
 const rows=dates.filter(x=>days[x]).map(x=>days[x])
 const a=aggregate(rows),p=portions(a.payments)
 const methods=ledgerMethods.slice(0,a.payments.length)
 const series=dates.map(key=>({date:key,label:key.slice(-2),...aggregate(days[key]?[days[key]]:[])}))
 const exportCsv=()=>download(dates[0]+'_'+dates.at(-1),[['Fecha','Pedidos','Ventas S/','Cobrado S/','Por cobrar S/','Ticket promedio S/','Gastos y compras S/','Saldo operativo S/','Diferencia S/',...methods],...[...rows,null].map(day=>{
 const x=day?aggregate([day]):a
 return [day?day.date:'TOTAL',x.qty,...[x.gross,x.collected,x.pending,x.ticket,x.costs,x.net].map(v=>(v/100).toFixed(2)),day&&!day.closed?'Abierta':(x.difference/100).toFixed(2),...methods.map((_,i)=>((x.payments[i]||0)/100).toFixed(2))]
 })])
 const [history,setHistory]=useState(null)
 const selected=range==='1'&&d?.date!==date&&days[date] ? date : null
 useEffect(()=>{
   if(!selected)return
   let active=true
   setHistory(null)
   call(null,'?date='+selected).then(x=>{
     if(active)setHistory({date:selected,orders:x.day?.orders})
   }).catch(()=>{if(active)setHistory({date:selected})})
   return ()=>{active=false}
 },[selected,m.demo])
 const hourly=range==='1'
 const orders=d?.date===date?d.orders:history?.date===date?history.orders:null
 return <div className="reports">
 <div className="between wrap reportFilters">
 <div className="wrap"><div className="ranges">{[['1','Día'],['14','14 días'],['month','Mes']].map(([id,label])=><button key={id} aria-pressed={range===id} onClick={()=>change(id)}>{label}</button>)}</div>
 {range==='month'?<input type="month" aria-label="Mes del reporte" value={month} onChange={e=>{if(e.target.value)M(e.target.value)}}/>:range==='1'?<input type="date" aria-label="Fecha del reporte" value={date} onChange={e=>{if(e.target.value)D(e.target.value)}}/>:<span className="rangeDate"><CalendarDays size={17}/>{show(dates[0])} – {show(today)}</span>}</div>
 <button disabled={!rows.length} onClick={exportCsv}><Download size={17}/>Exportar CSV</button></div>
 <div className="metrics">{[
 ['Ventas',a.gross,a.qty+' pedidos sin anulados',ReceiptText],
 ['Cobrado',a.collected,'Pagos registrados',Wallet],
 ['Por cobrar',a.pending,'Pedidos pendientes de pago',HandCoins],
 ['Ticket promedio',a.ticket,'Ventas entre pedidos',ChartNoAxesCombined]
 ].map(([label,value,sub,I])=><div className="panel" key={label}><span><I size={18}/>{label}</span><h2>{money(value)}</h2><small>{sub}</small></div>)}</div>
 <div className="visuals"><section className="panel"><h2>{hourly?'Ventas por hora del pedido':'Ventas por jornada'}</h2>
 <div className="chartkey"><span><i/>Cobrado</span><span><i/>Por cobrar</span></div>
  {selected&&!orders?<div className="nochart" role="status">{history?.date===date?'No se pudo cargar el detalle por hora. Vuelve a seleccionar la fecha.':'Cargando detalle…'}</div>:<Bars key={dates.join()} series={hourly?hours(orders||[]):series} hourly={hourly}/>}</section>
 <section className="panel"><h2>Medios de pago</h2>
 <div className="ring" style={{background:a.collected?'conic-gradient('+colors[0]+' 0 '+a.payments[0]/a.collected*100+'%, '+colors[1]+' 0 '+(a.payments[0]+a.payments[1])/a.collected*100+'%, '+colors[2]+' 0)':'#edf1f4'}}><div><small>Cobrado</small><b>{money(a.collected)}</b></div></div>
 {methods.map((x,i)=><div className="method" key={x}><i style={{'--dot':colors[i]}}/>{x}<b>{money(a.payments[i])}</b><small>{p[i]}%</small></div>)}</section></div>
 <div className="split"><section className="panel"><h2>Balance del periodo</h2>
 {[['Cobrado',a.collected],['Gastos y compras',a.costs],['Saldo operativo',a.net],['Descuadre de cajas cerradas',a.difference]].map(([label,n])=><div className="between line" key={label}>{label}<b className={n<0?'red':''}>{money(n)}</b></div>)}
 <p>El saldo resta gastos y compras a los cobros. El fondo inicial, los retiros y los ingresos adicionales solo afectan la caja.</p></section>
 <section className="panel"><h2>Detalle de jornadas</h2><div className="daysRoll">{[...rows].reverse().map(day=><button className="between line" key={day.date} onClick={()=>showDay(day.date)}><span>{show(day.date)}<small>{day.closed?'Cerrada':'Abierta'} · {day.qty} pedidos</small></span><span>{money(day.sales+day.pending)}<small>{money(day.sales)} cobrados</small></span><ChevronRight/></button>)}</div>{!rows.length&&<p>No hay jornadas registradas.</p>}</section></div>
 </div>
}
