'use client'
import {useState,useEffect} from 'react'
import {BookOpen,MessageCircle,MapPin,Clock3,UserRound,ChevronLeft,ChevronRight,Utensils,Phone} from 'lucide-react'
import {theme,pathFor} from './brand'
import './showcase.css'
export default function Showcase({b}){
 const [idx,change]=useState(0),[slides,set]=useState(false)
 const path=pathFor(b.slug),photos=[b.cover,b.photo1,b.photo2,b.photo3].filter(Boolean)
 const wa='https://wa.me/51'+b.phone+'?text='+encodeURIComponent('¡Hola, '+b.name+'! Quisiera hacer un pedido.')
 useEffect(()=>{
  if(slides||photos.length<2||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const timer=setInterval(()=>change(x=>(x+1)%photos.length),6000)
  return()=>clearInterval(timer)
 },[slides,photos.length])
 const go=x=>{set(true);change((x+photos.length)%photos.length)}
 return <main className="showcase" style={theme(b)}>
 <section className="sc-intro">
 {photos.length>0&&<img className="sc-bg" key={idx} src={photos[idx]} alt=""/>}
 <div className="sc-container">
 <nav><div className="sc-brand">{b.logo?<img src={b.logo} alt=""/>:<Utensils/>}<strong>{b.name}</strong></div>
 <a className="sc-call" href={'tel:+51'+b.phone}><Phone size={18}/>{b.phone}</a></nav>
 <div className="sc-content"><small>{b.type}</small><h1>{b.headline}</h1>
 <div className="sc-buttons"><a href={path+'/carta'}><BookOpen/>Ver la carta</a><a href={wa}><MessageCircle/>Pedir por WhatsApp</a></div></div>
 {photos.length>1&&<div className="sc-slides"><button aria-label="Foto anterior" onClick={()=>go(idx-1)}><ChevronLeft/></button>
 {photos.map((v,i)=><button aria-current={idx===i} key={i} aria-label={'Ver foto '+(i+1)} onClick={()=>go(i)}/>)}
 <button aria-label="Siguiente foto" onClick={()=>go(idx+1)}><ChevronRight/></button><button onClick={()=>set(!slides)}>{slides?'Reproducir':'Pausar'}</button></div>}</div></section>
 <section className="sc-info sc-container"><div><MapPin/><div><strong>Visítanos</strong><a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(b.address)}>{b.address}</a></div></div><div><Clock3/><div><strong>Horario</strong>{b.hours}</div></div></section>
 {photos.length>1&&<section className="sc-photos sc-container">{photos.slice(1).map((v,i)=><button key={i} onClick={()=>{go(i+1);window.scrollTo({top:0})}} aria-label={'Ampliar imagen '+(i+1)}><img src={v} loading="lazy" alt=""/></button>)}</section>}
 <footer className="sc-container"><b>{b.name}</b><a href={path+'/equipo'}><UserRound size={18}/>Acceso del equipo</a></footer>
 </main>
}
