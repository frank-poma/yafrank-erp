'use client'
import {useEffect,useState} from 'react'
import {createPortal} from 'react-dom'
import {Download,Printer} from 'lucide-react'
import {useLocal} from './Local'
import {fish,waves} from './mark.js'

function Ticket({pages}){
 return pages.map(({width,height,parts},n)=><svg key={n} className="slip" viewBox={'0 0 '+width+' '+height} xmlns="http://www.w3.org/2000/svg" role="group" aria-label={'Boleta de prueba, página '+(n+1)}>
  {parts.map(({kind,str,x,y,w,h,size,b,fill,k},i)=>{
    if(kind==='rect')return <rect key={i} x={x} y={y} width={w} height={h} fill={fill}/>
    if(kind==='image')return <image key={i} href={str} x={x} y={y} width={w} height={h}/>
    if(kind==='logo')return <g key={i} transform={'translate('+x+' '+y+') scale('+k+')'}><path d={fish} fill={fill}/><circle cx={42} cy={19} r={2.6} fill="white"/><path d={waves} fill="none" stroke={fill} strokeWidth="3.5" strokeLinecap="round"/></g>
    return <text key={i} x={x} y={y} fontFamily="Inter, sans-serif" fontSize={size} fontWeight={b?700:400} fill={fill}>{str}</text>
  })}
 </svg>)
}
const font=async path=>{
 const response=await fetch(path)
 if(!response.ok)throw Error('Fuente no disponible')
 return response.arrayBuffer()
}
export default function Receipt({order}){
 const brand=useLocal()
 const [result,set]=useState(null),[retry,again]=useState(0)
 const input=JSON.stringify(order)
 useEffect(()=>{
   let active=true,url
   Promise.all([import('./receipt.js'),font('/Inter_400Regular.ttf'),font('/Inter_700Bold.ttf')]).then(async ([module,...fonts])=>{
     const logo=brand.logo?await font(brand.logo).then(x=>new Uint8Array(x)).catch(()=>null):null
     const {pages,name,bytes}=await module.createReceipt(JSON.parse(input),fonts,brand,logo)
     if(!active)return
     url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
     set({input,pages,name,url})
   }).catch(()=>{if(active)set({input,error:true})})
   return ()=>{active=false;if(url)URL.revokeObjectURL(url)}
 },[input,retry])
 if(result?.input!==input)return <p role="status">Preparando boleta…</p>
 if(result.error)return <><p role="alert">No se pudo preparar la boleta. Revisa tu conexión.</p><button onClick={()=>{set(null);again(n=>n+1)}}>Reintentar</button></>
 return <>
   <div className="receiptFrame"><Ticket pages={result.pages}/></div>
   <div className="receiptActions">
     <button className="primary" onClick={()=>{const a=document.createElement('a');a.href=result.url;a.download=result.name;document.body.appendChild(a);a.click();a.remove()}}><Download size={18}/>Descargar PDF</button>
     <button onClick={()=>window.print()}><Printer size={18}/>Imprimir</button>
   </div>
   {createPortal(<div aria-hidden="true" className="printReceipt"><Ticket pages={result.pages}/></div>,document.body)}
 </>
}
