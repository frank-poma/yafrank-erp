'use client'
import {useEffect,useState} from 'react'
import {Plus,ShieldCheck,Search,LogOut,Check,Upload,Copy,ExternalLink,Utensils,Layers,Palette,Contact,RefreshCw,BookOpen,Users,Globe,MessageCircle,ImagePlus,Trash2,LayoutDashboard,ChevronRight,CheckCircle2} from 'lucide-react'
import {features,theme,pathFor,slugOK} from './brand'
import {plans} from './digital'
import './control.css'
const blank={name:'',slug:'',type:'Restaurante',phone:'',address:'',email:'',pin:'',hours:'',headline:'Bienvenidos a nuestra mesa',plan:'Basic',color:'#00675f',accent:'#ffd55c',custom:true}
const slugify=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,45)
const palettes=[['#00675f','#ffcf52'],['#842629','#ffdc9a'],['#103963','#78dbff'],['#352540','#ffba8e'],['#292c23','#cbef83']]
const sections=[['Plan',Layers],['Marca y fotos',Palette],['Datos y acceso',Contact]]
const links=[['Página principal','',Globe],['Carta digital','/carta',BookOpen],['Acceso del equipo','/equipo',Users]]
async function resize(file,kind){
 if(!file||file.size>12*1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Elige una foto JPG, PNG o WebP de hasta 12 MB.')
 const img=await createImageBitmap(file)
 const canvas=document.createElement('canvas')
 const scale=Math.min(1,(kind==='logo'?540:kind==='yape'?1024:1750)/Math.max(img.width,img.height))
 canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale))
 canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
 img.close()
 const blob=await new Promise(done=>canvas.toBlob(done,kind==='logo'||kind==='yape'?'image/png':'image/jpeg',.84))
 if(!blob||blob.size>1200000)throw Error('La imagen pesa demasiado. Prueba una versión más pequeña.')
 return blob
}
function Mark({b}){
 return <span className="ct-mark" style={theme(b)}>{b.logo?<img src={b.logo} alt=""/>:b.slug==='yafrank'?<img src="/favicon.svg" alt=""/>:<Utensils size={23}/>}</span>
}
function Preview({b}){
 const image=b.cover||b.photo1||b.photo2||b.photo3||(!b.custom?'/mar/limon.webp':'')
 return <div className="ct-preview" style={theme(b)}>
 {image&&<img alt="" src={image}/>}<div className="ct-post">
 <div><Mark b={b}/><strong>{b.name||'Tu restaurante'}</strong></div>
 <small>{b.type}</small><strong>{b.headline}</strong>
 <div><span><BookOpen/>Ver la carta</span><MessageCircle/> WhatsApp</div>
 </div></div>
}
export default function Control({proof,back,exit}){
 const [shops,set]=useState([]),[b,edit]=useState(null),[adding,add]=useState(false),[tab,pick]=useState(0),[q,filter]=useState(''),[level,choose]=useState(''),[busy,wait]=useState(false),[error,fail]=useState(''),[msg,tell]=useState(''),[touched,touch]=useState(false),[qr,see]=useState('')
 const schedule=b?.schedule||{days:[1,2,3,4,5,6],first:10,last:16}
 const current=shops.find(s=>s.slug===b?.slug),dirty=adding||JSON.stringify(b)!==JSON.stringify(current||null)
 const found=shops.filter(s=>(!level||s.plan===level)&&slugify(s.name+' '+s.slug+' '+s.email).includes(slugify(q)))
 const canLeave=()=>!busy&&(!dirty||confirm('¿Descartar los cambios sin guardar?'))
 function select(s,isNew=false){
  edit(s);add(isNew);touch(false);pick(isNew?2:0);fail('');tell('');see('')
 }
 function patch(fields){
  edit({...b,...(b.slug==='yafrank'&&Object.keys(fields).some(k=>!['plan','custom','schedule'].includes(k))?{custom:true}:{}),...fields})
  fail('');tell('')
 }
 async function api(path='',body){
  const file=body instanceof Blob
  const r=await fetch('/api/control'+path,{headers:{'x-yaf-pin-proof':proof,...(file?{}:{'Content-Type':'application/json'})},method:body?'POST':'GET',body:file?body:JSON.stringify(body),cache:'no-store'})
  const info=await r.json()
  if(!r.ok)throw Error(info.error)
  return info
 }
 async function reload(){
  wait(true);fail('')
  try{const {shops:list}=await api();set(list);select(list.find(s=>s.slug===b?.slug)||list[0])}catch(e){fail(e.message)}finally{wait(false)}
 }
 useEffect(()=>{reload()},[])
 useEffect(()=>{const warn=e=>{if(dirty){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn)},[dirty])
 useEffect(()=>()=>{if(qr)URL.revokeObjectURL(qr)},[qr])
 async function upload(kind,file){
  if(!file||busy)return
  wait(true);fail('')
  try{
   if(!slugOK(b.slug))throw Error('Primero completa el enlace del restaurante en Datos y acceso.')
   const body=await resize(file,kind)
   const {value}=await api('?slug='+b.slug+'&upload='+kind,body)
   patch({[kind]:value})
   if(kind==='yape')see(URL.createObjectURL(body))
  }catch(e){fail(e.message)}finally{wait(false)}
 }
 function field(k,label,limit,props={}){
  return <label>{label}<input maxLength={limit} value={b[k]||''} disabled={busy} onChange={e=>{const value=e.target.value;patch({[k]:value,...(adding&&!touched&&k==='name'?{slug:slugify(value)}:{})})}} {...props}/></label>
 }
 const hasFiles=b&&['cover','photo1','photo2','photo3','logo','yape'].some(k=>b[k])
 function asset(k,title){
  const img=k==='yape'?qr:b[k]
  return <div className="ct-asset" key={k}>{img?<img src={img} alt={title}/>:<span>{b[k]?<Check/>:<ImagePlus/>}</span>}
  <div><strong>{title}</strong><label><Upload size={16}/>{b[k]?'Cambiar':'Subir imagen'}<input type="file" accept="image/jpeg,image/png,image/webp" aria-label={title} onChange={e=>{upload(k,e.target.files[0]);e.target.value=''}} disabled={busy}/></label></div>
  {b[k]&&<button type="button" aria-label={'Quitar '+title} onClick={()=>{patch({[k]:''});if(k==='yape')see('')}}><Trash2/></button>}</div>
 }
 async function save(e){
  e.preventDefault()
  if(!dirty||busy)return
  if(!slugOK(b.slug)||!b.name.trim()||!b.type.trim()||!b.address.trim()||!b.hours.trim()||!/^9\d{8}$/.test(b.phone)||adding&&(!/^\d{6}$/.test(b.pin)||!/^\S+@\S+\.\S+$/.test(b.email))){
   pick(2);fail('Completa los datos, el WhatsApp de 9 dígitos y, al crear, el correo y PIN de 6 dígitos.');return
  }
  if(!schedule.days.length||schedule.first>schedule.last){pick(2);fail('Revisa los días y los horarios de reserva.');return}
  if(!b.headline.trim()){pick(1);fail('Agrega un título para la portada.');return}
  if(!adding&&b.plan!==current.plan&&!confirm('¿Cambiar el plan de '+b.name+' de '+current.plan+' a '+b.plan+'? El cambio será inmediato.'))return
  wait(true);fail('')
  try{
   const {shop}=await api('?slug='+b.slug,{...b,action:adding?'create':'update'})
   set(adding?[...shops,shop]:shops.map(s=>s.slug===shop.slug?shop:s))
   select(shop);filter('');choose('')
   tell(adding?'Restaurante creado. Comparte el acceso del equipo y el PIN temporal por separado.':'Cambios guardados en '+shop.name+'.')
  }catch(e){fail(e.message)}finally{wait(false)}
 }
 async function copy(url){
  try{await navigator.clipboard.writeText(location.origin+url);tell('Enlace copiado.')}catch{prompt('Copia este enlace',location.origin+url)}
 }
 return <div className="ct">
 <div className="ct-nav"><div><span className="ct-symbol"><ShieldCheck/></span><strong>Superadministrador</strong><span className="ct-rule"/><span>Restaurantes</span></div>
 <div><button onClick={()=>canLeave()&&back()}><LayoutDashboard/>Mi ERP</button><button onClick={()=>canLeave()&&exit()}><LogOut/>Salir</button></div></div>
 <div className="ct-frame">
 <div className="ct-title"><div><h1>Mis restaurantes</h1><p>Gestiona los planes, la identidad y los accesos de cada negocio.</p></div>
 <button className="ct-action" disabled={busy||!shops.length} onClick={()=>{if(canLeave()){select(blank,true);filter('');choose('')}}}><Plus/>Nuevo restaurante</button></div>
 <div className="ct-grid">
 <div className="ct-list">
 <div className="ct-between"><h2>Locales <span>{shops.length}</span></h2><button title="Actualizar" aria-label="Actualizar lista" onClick={()=>canLeave()&&reload()}><RefreshCw/></button></div>
 <label className="ct-search"><Search/><input aria-label="Buscar restaurante" placeholder="Buscar restaurante" value={q} onChange={e=>filter(e.target.value)}/></label>
 <div className="ct-filters">{['',...plans].map(x=><button key={x} aria-pressed={level===x} onClick={()=>choose(x)}>{x||'Todos'}</button>)}</div>
 <div className="ct-items">{found.map(s=><button key={s.slug} aria-pressed={!adding&&s.slug===b?.slug} onClick={()=>canLeave()&&select(s)}><Mark b={s}/><div><strong>{s.name}</strong><small>{s.plan}</small></div><ChevronRight/></button>)}
 {!found.length&&<p>{busy?'Cargando…':'Sin coincidencias'}</p>}</div>
 <div className="ct-counts">{plans.map(x=><span key={x}>{x} <b>{shops.filter(s=>s.plan===x).length}</b></span>)}</div>
 </div>
 {b?<form noValidate onSubmit={save} className="ct-edit">
 <div className="ct-heading"><Mark b={b}/><div><h2>{b.name||'Nuevo restaurante'}</h2><p>{adding?'Nuevo local · '+b.plan:current.email}</p></div>
 {!adding&&<a href={pathFor(b.slug)||'/'} target="_blank" rel="noreferrer"><ExternalLink/>Ver web</a>}</div>
 <div className="ct-tabs">{sections.map(([label,Icon],i)=><button key={i} type="button" aria-pressed={tab===i} onClick={()=>pick(i)}><Icon/>{label}</button>)}</div>
 <fieldset disabled={busy} className="ct-body">
 {tab===0&&<><h3>Plan del restaurante</h3><p>Elige las funciones disponibles. La asignación es manual y no genera cargos.</p>
 <div className="ct-plans">{plans.map((x,i)=><button type="button" key={x} aria-pressed={x===b.plan} onClick={()=>patch({plan:x})}>
 <div className="ct-between"><strong>{x}</strong>{b.plan===x?<CheckCircle2/>:<span/>}</div><p>{features[i]}</p>{!adding&&x===current.plan&&<small>Plan actual</small>}</button>)}</div>
 {!adding&&<><h3>Enlaces del restaurante</h3><div className="ct-links">{links.map(([t,s,Icon])=>{const path=pathFor(b.slug)+s||'/';return <div key={s}><Icon/><div><b>{t}</b><small>{path}</small></div><button type="button" aria-label={'Copiar '+t} onClick={()=>copy(path)}><Copy/></button><a href={path} aria-label={'Abrir '+t} target="_blank" rel="noreferrer"><ExternalLink/></a></div>})}</div></>}
 </>}
 {tab===1&&<><h3>Vista previa de la portada</h3><p>{!b.custom?'YAFRANK usa su portada animada original. Editar la marca o los datos públicos activa la portada personalizable.':'Prueba tu identidad visual antes de guardar los cambios.'}</p>
 <Preview b={b}/>
 {b.slug==='yafrank'&&<label className="ct-check"><input type="checkbox" checked={!b.custom} onChange={e=>patch({custom:!e.target.checked})}/>Usar el diseño y los datos originales de YAFRANK</label>}
 {field('headline','Título de portada',84)}
 <div className="ct-cols">{[['color','Color principal'],['accent','Color de botones']].map(([k,t])=><label key={k}>{t}<span className="ct-color"><input type="color" value={b[k]} onChange={e=>patch({[k]:e.target.value})}/>{b[k].toUpperCase()}</span></label>)}</div>
 <div className="ct-palettes">{palettes.map(([color,accent])=><button key={color} type="button" aria-label={'Combinar '+color+' con '+accent} onClick={()=>patch({color,accent})} style={{background:'linear-gradient(112deg,'+color+' 59%,'+accent+' 60%)'}}/>)}</div>
 <h3>Logo y fotografías</h3><p>JPG, PNG o WebP de hasta 12 MB. Usa fotos horizontales para la galería y un logo cuadrado.</p>
 <div className="ct-media">{[['logo','Logo'],['cover','Portada'],['photo1','Galería 1'],['photo2','Galería 2'],['photo3','Galería 3']].map(x=>asset(...x))}</div></>}
 {tab===2&&<><h3>Información pública</h3><div className="ct-cols">{field('name','Nombre comercial',44,{placeholder:'Nombre del restaurante'})}{field('type','Tipo de negocio',32)}</div>
 <div className="ct-cols">{field('phone','WhatsApp (+51)',9,{inputMode:'numeric',placeholder:'9XX XXX XXX'})}{field('hours','Horario de atención',96,{placeholder:'Mar a dom · 12 pm a 9 pm'})}</div>
 {field('address','Dirección, distrito y ciudad',150)}
 {b.plan==='Premium'&&<details className="ct-hours"><summary>Horarios de reservas y pedidos programados</summary><p>Turnos de una hora, en horario de Lima. Ajusta estos horarios para que coincidan con el texto de atención.</p>
 <div>{['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'].map((x,i)=><button type="button" key={x} aria-pressed={schedule.days.includes(i)} onClick={()=>patch({schedule:{...schedule,days:schedule.days.includes(i)?schedule.days.filter(n=>n!==i):[...schedule.days,i]}})}>{x}</button>)}</div>
 <div className="ct-cols">{[['first','Primer turno'],['last','Último turno']].map(([k,title])=><label key={k}>{title}<select value={schedule[k]} onChange={e=>patch({schedule:{...schedule,[k]:+e.target.value}})}>{Array.from({length:24},(_,i)=><option key={i} value={i}>{String(i).padStart(2,'0')+':00'}</option>)}</select></label>)}</div></details>}
 <label>Enlace del local<input value={adding?b.slug:pathFor(b.slug)||'/'} readOnly={!adding||hasFiles} onChange={e=>{touch(true);patch({slug:e.target.value.toLowerCase()})}} maxLength={45} placeholder="mi-restaurante"/></label>
 {adding&&<p>Se publicará en /r/{b.slug||'mi-restaurante'}. El enlace se fija al subir imágenes o crear el local.</p>}
 <h3>Administrador del restaurante</h3>
 {adding?<><div className="ct-cols">{field('email','Correo personal',150,{type:'email',autoComplete:'off'})}{field('pin','PIN temporal de 6 dígitos',6,{type:'password',inputMode:'numeric',autoComplete:'new-password'})}</div>
 <p>El administrador ingresará desde su enlace de equipo. Entrega el PIN en privado. El local comienza sin ventas ni productos. Agrega los platos desde Carta en el ERP.</p></>:<p>{b.email}</p>}
 {b.slug!=='yafrank'&&<><h3>Cobros por Yape</h3><p>Sin un QR propio solo se ofrece efectivo. Verifica el titular antes de usarlo en caja.</p>{asset('yape',b.yape?'QR de Yape configurado':'QR de Yape')}</>}
 </>}
 </fieldset>
 <div className="ct-save"><div aria-live="polite" className={error?'ct-error':''}>{error||msg||(busy?'Procesando…':dirty?'Cambios sin guardar':'Todo guardado')}</div>
 {dirty&&<button type="button" disabled={busy} onClick={()=>select(adding?shops[0]:current)}>Cancelar</button>}
 <button className="ct-action" disabled={!dirty||busy}><Check/>{adding?'Crear restaurante':'Guardar cambios'}</button></div>
 </form>:<p role="status">{error||'Cargando restaurantes…'}</p>}
 </div></div></div>
}
