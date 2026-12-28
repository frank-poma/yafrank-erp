'use client'
import {useEffect,useRef,useState} from 'react'
import {Play,Pause,Utensils,Mouse} from 'lucide-react'
import {dishes} from './catalog'
import {waves} from './mark'
import './motion.css'

const scenes=[
  {image:'limon',dish:dishes[1],title:'Sabores del mar',script:'en tu mesa',alt:'Limón recién exprimido sobre un ceviche mixto con langostinos'},
  {image:'fuego',dish:dishes[7],title:'Del fuego',script:'a tu plato',alt:'Chicharrón de pescado dorándose al fuego en la cocina'}
]

export default function Marina({choose,covered}){
  const root=useRef(null),first=useRef(null)
  const [index,select]=useState(0),[paused,pause]=useState(false)
  const [away,hide]=useState(false),[reduced,reduce]=useState(false)
  const scene=scenes[index]
  useEffect(()=>{
    const section=root.current
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)')
    const update=()=>reduce(preference.matches)
    update()
    preference.addEventListener('change',update)
    let visible=true
    const visibility=()=>hide(!visible || document.hidden)
    const observer=new IntersectionObserver(([entry])=>{
      visible=entry.intersectionRatio>.08
      visibility()
    },{threshold:[0,.08,.1]})
    observer.observe(section)
    document.addEventListener('visibilitychange',visibility)
    return ()=>{
      observer.disconnect()
      preference.removeEventListener('change',update)
      document.removeEventListener('visibilitychange',visibility)
    }
  },[])
  const stopped=covered||paused||away||reduced
  function show(n){
    select((n+scenes.length)%scenes.length)
    pause(true)
  }
  return <section className={'splash cinema'+(stopped?' still':'')} ref={root} aria-label="Platos destacados" aria-roledescription="carrusel"
    onTouchStart={e=>{first.current=e.touches.length===1?e.touches[0]:null}}
    onTouchCancel={()=>{first.current=null}}
    onTouchEnd={e=>{
      const a=first.current,b=e.changedTouches[0]
      first.current=null
      if(!a||!b)return
      const dx=b.clientX-a.clientX
      if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(b.clientY-a.clientY)*1.6)show(index+Math.sign(-dx))
    }}>
    <div className="panorama">
      {scenes.map(({image,alt},i)=><div key={image} aria-hidden={i!==index} className={'scene '+image+(i===index?' live':'')}>
        <img src={'/mar/'+image+'.webp'} fetchPriority={i===0?'high':'low'} alt={alt} draggable="false"/>
        {image==='fuego'&&Array.from({length:18},(_,j)=><i aria-hidden="true" key={j} style={{'--j':j,'--drift':(j%3-1)*39-(j%4)*7+'px','--x':(66+j*7%33)+'%'}}/>)}
      </div>)}
    </div>
    <div className="intro">
      <p className="eyebrow"><svg width="43" height="24" viewBox="0 0 56 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" aria-hidden="true"><path d={waves} transform="translate(0 -30)"/></svg>Cevichería peruana</p>
      <h1 key={scene.image}>{scene.title} <em>{scene.script}<svg viewBox="0 0 385 30" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M2 25 Q69 3 189 3 T384 15 Q298 10 247 12 Q307 13 343 20 Q212 8 70 24 L100 18 Q59 20 1 30 Z"/></svg></em></h1>
      <div className="actions">
        <a className="gold" href="/carta"><Utensils size={19}/>Ver la carta</a>
        <button className="featured" aria-label={'Ver '+scene.dish.name} onClick={()=>choose(scene.dish)}>{scene.dish.name}</button>
      </div>
    </div>
    <div className="picker" role="group" aria-label="Cambiar plato destacado" onKeyDown={e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault()
        const n=(index+(e.key==='ArrowLeft'?-1:1)+scenes.length)%scenes.length
        show(n)
        e.currentTarget.querySelectorAll('.slide')[n].focus()
      }
    }}>
      {scenes.map(({dish,image},i)=><button className="slide" key={image} aria-label={'Mostrar '+dish.name} aria-pressed={i===index} onClick={()=>show(i)}>
        0{i+1}<span>{i===index&&<i onAnimationEnd={()=>{if(!stopped)select(n=>(n+1)%scenes.length)}}/>}</span>
      </button>)}
      {!reduced&&<button className="play" aria-label={paused?'Reproducir carrusel':'Pausar carrusel'} onClick={()=>pause(!paused)}>
        {paused?<Play size={16} fill="currentColor"/>:<Pause size={16} fill="currentColor"/>}
      </button>}
    </div>
    <a href="#sabores" className="discover" aria-label="Descubrir los platos"><Mouse size={26} strokeWidth={1.45}/></a>
  </section>
}
