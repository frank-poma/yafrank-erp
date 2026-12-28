import {methods,ledgerMethods,sum,total,collected} from './model.js'

// Monetary inputs and outputs are integer céntimos. Round only the final mean.
export function aggregate(days){
  const columns=days.some(d=>d.payments[2])?ledgerMethods:methods
  const payments=columns.map((_,index)=>sum(days,d=>d.payments[index]??0))
  const collected=sum(payments,x=>x),pending=sum(days,d=>d.pending)
  const gross=collected+pending,qty=sum(days,d=>d.qty),costs=sum(days,d=>d.costs)
  return {payments,collected,pending,gross,qty,costs,net:collected-costs,
    ticket:qty?Math.round(gross/qty):0, difference:sum(days.filter(d=>d.closed),d=>d.diff)}
}
export function datesFor(end,month,range){
  const date=new Date((range==='month'?month+'-01':end)+'T12:00:00Z')
  const size=range==='month'?new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate():Number(range)
  return Array.from({length:size},(_,i)=>new Date(date.getTime()+86400000*(range==='month'?i:i-size+1)).toISOString().slice(0,10))
}
export function hours(orders){
  const series=Array.from({length:24},(_,h)=>({label:String(h).padStart(2,'0'),qty:0,gross:0,collected:0}))
  for(const o of orders){
    if(o.deleted)continue
    const x=series[new Date(o.at-18000000).getUTCHours()]
    x.qty++;x.gross+=total(o);x.collected+=collected(o)
  }
  return series
}
// Largest-remainder rounding avoids 99.9% and 100.1% totals.
export function portions(values){
 const n=sum(values,v=>v)
 if(!n)return values.map(()=>0)
 const scaled=values.map(v=>v*1000/n),parts=scaled.map(Math.floor)
 const order=scaled.map((v,i)=>({i,rem:v-parts[i]})).sort((a,b)=>b.rem-a.rem)
 for(let j=0;j<1000-sum(parts,v=>v);j++)parts[order[j].i]++
 return parts.map(v=>v/10)
}
