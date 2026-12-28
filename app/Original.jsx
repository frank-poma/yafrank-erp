'use client'
import {useEffect,useRef,useState} from 'react'
import {ShoppingBag, Navigation, Expand, Plus, Minus, Phone, MapPin, Clock, X, Menu, Trash2, UserRound, Fish, ChefHat, Soup, CookingPot, LayoutGrid, Shell} from 'lucide-react'
import {fish,waves} from './mark'
import {dishes as original,categories,soles,basket,whatsapp,orderLink,quantity} from './catalog'
import './mar.css'
import Marina from './Marina'

const links=[['inicio','Inicio'],['sabores','Especialidades'],['carta','Nuestra carta'],['galeria','Galería'],['pedidos','Cómo pedir'],['contacto','Encuéntranos']]
const directions=encodeURIComponent('Av. María Parado de Bellido 380, Comas, Lima, Perú')
const gallery=[
  ['mesa-2','El toque final de cilantro'],['mesa-1','Almuerzo entre amigos'],['plato-8','Sudado de pescado'],['mesa-3','Un brindis en la mesa'],
  ['plato-6','Trío marino'],['fuego','Chicharrón al fuego'],['mesa-0','Causa de langostinos para compartir'],['limon','Ceviche mixto al limón']
]
const icons=[LayoutGrid,Fish,ChefHat,Shell,CookingPot]
const contact=whatsapp('¡Hola, YAFRANK! Quisiera consultar sobre la carta.')
const storage='yafrank:carta:1'
function Brand(){
  return <a className="brand" href="#inicio" aria-label="Cevichería YAFRANK, inicio"><svg width="54" height="54" viewBox="0 0 56 56" aria-hidden="true"><path d={fish} fill="currentColor"/><circle cx="42" cy="19" r="2.7" fill="#071d30"/><path d={waves} stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" fill="none"/></svg><span>YAFRANK<small>CEVICHERÍA</small></span></a>
}
function WA(){return <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fillRule="evenodd" d="M12 1.2a10.7 10.7 0 0 0-9.3 16L1.15 23l5.94-1.56A10.74 10.74 0 1 0 12 1.2zm0 1.92a8.82 8.82 0 1 1-4.52 16.4l-.35-.21-3.28.86.87-3.19-.22-.36A8.82 8.82 0 0 1 12 3.12z"/><path d="M8.41 6.8c-.3 0-.5.09-.74.35-.31.34-1.11 1.09-1.11 2.64 0 1.53 1.12 3.04 1.28 3.25.16.22 2.1 3.34 5.33 4.41 1.58.54 2.46.39 3.21.01.63-.31 1.51-1.15 1.51-2.14 0-.4-.08-.48-.35-.61-.29-.15-1.82-.92-2.14-1.02-.28-.11-.48-.17-.68.15l-1 1.19c-.16.2-.32.23-.6.09a7.58 7.58 0 0 1-3.64-3.21c-.18-.29 0-.46.14-.62.14-.17.8-.92.81-1.31.01-.25-.79-2.05-1.03-2.68-.17-.45-.47-.5-.99-.5z"/></svg>}
function Ripples(){return <svg width="50" height="26" viewBox="0 0 56 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" aria-hidden="true"><path d={waves} transform="translate(0 -30)"/></svg>}
function Stepper({name,value,onChange}){
  return <div className="stepper"><button aria-label={'Quitar una unidad de '+name} onClick={()=>onChange(-1)}>{value===1?<Trash2 size={17}/>:<Minus size={17}/>}</button><b>{value}</b><button aria-label={'Añadir una unidad de '+name} disabled={value===99} onClick={()=>onChange(1)}><Plus size={17}/></button></div>
}
function Sheet({label,close,side,children}){
  const ref=useRef(null)
  useEffect(()=>{const el=ref.current;el.showModal();return ()=>el.close()},[])
  return <dialog ref={ref} className={side?'bag':'view'} aria-label={label} onCancel={close} onClick={e=>{if(e.target===ref.current)close()}}><div className="sheet"><button className="close" aria-label="Cerrar" onClick={close}><X/></button>{children}</div></dialog>
}
export default function Home(){
  const [qty,setQty]=useState({}),[note,setNote]=useState(''),[category,setCategory]=useState('Todos')
  const [active,activate]=useState('inicio'),[open,setOpen]=useState(false),[item,choose]=useState(null),[show,toggle]=useState(false)
  const [notice,announce]=useState('')
  const [photo,setPhoto]=useState(null)
  const [overControls,setOverControls]=useState(false)
  const [scrolled,setScrolled]=useState(false)
  const [message,write]=useState('')
  const burger=useRef(null)
  const [dishes,setMenu]=useState(original)
  useEffect(()=>{fetch('/api/mesa',{headers:{'x-guest':crypto.randomUUID()}}).then(r=>r.json()).then(x=>{if(x.menu)setMenu(x.menu)}).catch(()=>{})},[])
  const cart=basket(qty,dishes)
  const menu=useRef(null)
  useEffect(()=>{
    if(!('IntersectionObserver' in window))return
    const watcher=new IntersectionObserver(entries=>{
      for(const entry of entries){
        if(entry.isIntersecting){
          entry.target.classList.add('arrive')
          watcher.unobserve(entry.target)
        }
      }
    },{rootMargin:'0px 0px 30px'})
    menu.current.querySelectorAll('article,.steps>div,.contacts>div,.editorial,.panels a,.mosaic button,.find').forEach(el=>watcher.observe(el))
    return ()=>watcher.disconnect()
  },[category])
  useEffect(()=>{
    try{const saved=JSON.parse(localStorage.getItem(storage));if(saved)setQty(Object.fromEntries(basket(saved).lines.map(d=>[d.id,d.q])))}catch{}
    const scroll=()=>{
      setScrolled(window.scrollY>42)
      const line=window.innerHeight-62
      setOverControls(['carta','galeria','contacto'].some(id=>{
        const r=document.getElementById(id).getBoundingClientRect()
        return r.top<=line+55&&r.bottom>=line-55
      }))
      const atBottom=window.scrollY+window.innerHeight>=document.documentElement.scrollHeight-6
      activate(atBottom?(location.hash==='#pedidos'?'pedidos':'contacto'):links.filter(([id])=>document.getElementById(id)?.getBoundingClientRect().top<=145).pop()?.[0]||'inicio')
    }
    scroll()
    const escape=e=>{if(e.key==='Escape'&&burger.current?.getAttribute('aria-expanded')==='true'){toggle(false);burger.current.focus()}}
    window.addEventListener('resize',scroll);window.addEventListener('hashchange',scroll);window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('keydown',escape)
    return ()=>{window.removeEventListener('resize',scroll);window.removeEventListener('hashchange',scroll);window.removeEventListener('scroll',scroll);window.removeEventListener('keydown',escape)}
  },[])
  function change(d,amount){
    const n=Math.min(dishes[d.id].left??99,quantity((qty[d.id]||0)+amount))
    const next={...qty,[d.id]:n}
    setQty(next)
    try{localStorage.setItem(storage,JSON.stringify(next))}catch{}
    if(!basket(next).count)setNote('')
    announce(n?d.name+' en tu pedido, '+n:'Se retiró '+d.name+' de tu pedido')
  }
  function checkout(){toggle(false);choose(null);setOpen(true)}
  return <div className="mar" id="inicio" ref={menu}>
    <a className="skip" href="#carta">Saltar a la carta</a>
    <header className={scrolled||show?'solid':''} onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))toggle(false)}}>
      <div className="wrap bar">
        <button className="burger" ref={burger} aria-controls="links" aria-label={show?'Cerrar menú':'Abrir menú'} aria-expanded={show} onClick={()=>toggle(!show)}>
          <span>{show?<X/>:<Menu/>}</span><b>{show?'Cerrar':'Menú'}</b>
        </button>
        <nav aria-label="Principal" className={show?'expanded':''} id="links">
          {links.map(([id,title])=><a key={id} href={'#'+id} aria-current={active===id?'location':undefined} onClick={()=>toggle(false)}>{title}</a>)}
          <a href="/carta">Carta digital ↗</a>
        </nav>
        <div onClick={()=>toggle(false)}><Brand/></div>
        <button className={'cart'+(cart.count?' has-items':'')} onClick={checkout} aria-label={'Mi pedido'+(cart.count?' '+soles(cart.total):'')+' '+cart.count}>
          <ShoppingBag size={20}/>
          <span>Mi pedido{cart.count>0&&<strong>{soles(cart.total)}</strong>}</span>
          <b key={cart.count}>{cart.count}</b>
        </button>
      </div>
    </header>
    <main onClick={()=>toggle(false)}>
      <Marina choose={i=>choose(dishes[i.id])} covered={!!item||open||show||photo!==null}/>
      <section id="sabores" aria-labelledby="sabores-title">
        <div className="editorial">
          <p>Especialidades de la casa</p>
          <h2 id="sabores-title">¿Qué se te antoja hoy?</h2>
          <a href="#carta" onClick={()=>setCategory('Todos')}>Ver toda la carta</a>
        </div>
        <div className="panels">
          {[[1,'mesa-2'],[2,'mesa-0'],[4,'fuego']].map(([i,image])=>
            <a href="#carta" key={image} onClick={()=>setCategory(categories[i])}>
              <img loading="lazy" alt="" src={'/mar/'+image+'.webp'}/>
              <span>{categories[i]}<small>Desde {soles(Math.min(...dishes.filter(d=>d.type===categories[i]).map(d=>d.price)))}</small></span>
            </a>)}
        </div>
      </section>
      <section className="wrap menu" id="carta" aria-labelledby="menutitle">
        <h2 id="menutitle"><Ripples/>Nuestra carta<Ripples/></h2>
        <div style={{textAlign:'center',margin:'20px 0'}}><a href="/carta" className="gold">Abrir carta digital ↗</a></div>
        <div className="filters" role="group" aria-label="Categorías de platos">{categories.map((cat,i)=>{const Icon=icons[i];return <button key={cat} aria-pressed={cat===category} onClick={()=>setCategory(cat)}><Icon size={18}/>{cat}</button>})}</div>
        <div className="grid" key={category}>{dishes.filter(d=>category==='Todos'||d.type===category).map(d=><article key={d.id}>
          <button className="dish" onClick={()=>choose(d)}><span className="framed"><img width="506" height="334" src={d.src} alt="" loading={d.id<3?'eager':'lazy'}/></span><span>{d.name}</span></button>
          <div className="buy"><strong>{soles(d.price)}</strong>{d.left===0?<b>Agotado</b>:qty[d.id]?<Stepper name={d.name} value={qty[d.id]} onChange={n=>change(d,n)}/>:<button className="add" aria-label={'Agregar '+d.name} onClick={()=>change(d,1)}><Plus size={18}/>Agregar</button>}</div>
        </article>)}</div>
        <p className="hint">Imágenes referenciales. Consulta por ingredientes y alérgenos antes de pedir.</p>
      </section>
      <section id="galeria" aria-labelledby="gal-title">
        <div className="editorial">
          <p>De la cocina a la mesa</p>
          <h2 id="gal-title">Un almuerzo entre amigos</h2>
        </div>
        <div className="mosaic">
          {gallery.map(([image,alt],i)=><button key={image} onClick={()=>setPhoto(i)} aria-label={'Ampliar imagen: '+alt}>
            <img alt="" loading="lazy" src={'/mar/'+image+'.webp'}/><Expand aria-hidden="true"/>
          </button>)}
        </div>
        <p className="hint">Imágenes referenciales de los platos y el ambiente.</p>
      </section>
      <section id="pedidos" className="guide">
        <div className="wrap">
          <h2><Ripples/>Cómo pedir<Ripples/></h2>
          <div className="steps">{[[Soup,'Elige tus platos','Explora la carta y agrega tus favoritos.'],[ShoppingBag,'Revisa tu pedido','Ajusta las cantidades y añade una nota si lo necesitas.'],[WA,'Confirma por WhatsApp','Envía tu pedido y coordina la entrega y el pago con nosotros.']].map(([Icon,title,desc])=><div key={title}><Icon/><h3>{title}</h3><p>{desc}</p></div>)}</div>
          <button className="gold" onClick={checkout}><ShoppingBag size={20}/>Ver mi pedido</button>
        </div>
      </section>
    </main>
    <footer id="contacto" onClick={()=>toggle(false)}>
      <div className="wrap find">
        <div><h2>Encuéntranos</h2><p>Av. María Parado de Bellido 380, Comas, Lima</p></div>
        <div className="routes">
          <a href={'https://www.google.com/maps/search/?api=1&query='+directions} target="_blank" rel="noopener noreferrer"><MapPin size={19}/>Google Maps</a>
          <a href={'https://www.waze.com/ul?q='+directions+'&navigate=yes'} target="_blank" rel="noopener noreferrer"><Navigation size={18}/>Waze</a>
        </div>
      </div>
      <iframe className="map" title="Mapa de la dirección de YAFRANK en Comas, Lima" loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={'https://www.google.com/maps?q='+directions+'&output=embed&hl=es&z=17'}/>
      <div className="write">
        <img alt="" loading="lazy" src="/mar/mesa-1.webp"/>
        <div>
          <h2>Escríbenos</h2>
          <label htmlFor="question">¿En qué te podemos ayudar?</label>
          <textarea id="question" maxLength={650} rows={3} placeholder="Quisiera consultar sobre…" value={message} onChange={e=>write(e.target.value)}/>
          <a className="gold" href={message.trim()?whatsapp('¡Hola, YAFRANK! '+message.trim()):contact} target="_blank" rel="noopener noreferrer"><WA/>Continuar en WhatsApp</a>
        </div>
      </div>
      <div className="wrap contacts">
        <div><h3><MapPin size={22}/>Visítanos</h3>
          <p>Av. María Parado de Bellido 380</p><p>Comas, Lima</p>
        </div>
        <div><h3><Clock size={22}/>Horario de atención</h3>
          <p>De lunes a sábado</p>
          <p><time dateTime="10:00">10:00 a. m.</time> a <time dateTime="17:00">5:00 p. m.</time></p>
        </div>
        <div><h3><Phone size={21}/>Pedidos y consultas</h3>
          <a href="tel:+51940310547">940 310 547</a>
          <a className="reach" href={contact} target="_blank" rel="noopener noreferrer"><WA/>Escríbenos por WhatsApp</a>
        </div>
      </div>
      <div className="wrap tail"><Brand/><a className="team" href="/equipo"><UserRound size={18}/>Acceso del equipo</a></div>
    </footer>
    {!overControls&&<a className="float-wa" aria-label="Consultar por WhatsApp" href={contact} target="_blank" rel="noopener noreferrer"><WA/><span>WhatsApp</span></a>}
    {photo!==null&&<Sheet label={gallery[photo][1]} close={()=>setPhoto(null)}>
      <img className="full" alt={gallery[photo][1]} src={'/mar/'+gallery[photo][0]+'.webp'}/>
      <div className="photonav">
        <button onClick={()=>setPhoto((photo+gallery.length-1)%gallery.length)}>Anterior</button>
        <span aria-live="polite">{photo+1} de {gallery.length}</span>
        <button onClick={()=>setPhoto((photo+1)%gallery.length)}>Siguiente</button>
      </div>
    </Sheet>}
    <div className="sr" role="status">{notice}</div>
    {item&&<Sheet label={item.name} close={()=>choose(null)}>
      <img className="full" src={item.src} alt={item.name}/>
      <div className="details"><h2>{item.name}</h2><p>{item.detail}</p><strong>{soles(item.price)}</strong>
        <button className="gold" disabled={(qty[item.id]||0)>=(item.left??99)} onClick={()=>{change(item,1);choose(null)}}><Plus size={20}/>Agregar a mi pedido</button></div>
    </Sheet>}
    {open&&<Sheet side label="Mi pedido" close={()=>setOpen(false)}>
      <h2>Mi pedido</h2>
      {!cart.count?<div className="empty"><ShoppingBag size={50}/><h3>Tu pedido está vacío</h3><a className="gold" href="#carta" onClick={()=>setOpen(false)}>Ver la carta</a></div>:<>
      <div className="items">{cart.lines.map(d=><div className="row" key={d.id}><img height="80" width="84" alt="" src={d.src}/><div><b>{d.name}</b><Stepper name={d.name} value={d.q} onChange={n=>change(d,n)}/></div><strong>{soles(d.q*d.price)}</strong></div>)}
      <label>Nota para el equipo (opcional)<textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={250} rows={3} placeholder="Ej. Un ceviche sin ají"/></label></div>
      <div className="summary"><h3>Total de platos <span>{soles(cart.total)}</span></h3>
      <p>La disponibilidad y los gastos de envío se confirman por WhatsApp.</p>
      <a className="send" href={orderLink(cart,note)} target="_blank" rel="noopener noreferrer"><WA/>Continuar en WhatsApp</a>
      <a className="more" href="#carta" onClick={()=>setOpen(false)}>Seguir eligiendo</a></div></>}
    </Sheet>}
  </div>
}
