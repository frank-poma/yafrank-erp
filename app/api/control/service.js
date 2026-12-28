import {originalBrand,configId,slugOK} from '../../brand.js'
import {initial,today} from '../../model.js'
import {setup,plans} from '../../digital.js'
import {lockPin,gate} from '../erp/access.js'
const response=(x,status=200)=>Response.json(x,{status,headers:{'Cache-Control':'private, no-store'}})
function check(ok,message='Revisa los datos.',status=400){if(!ok)throw Object.assign(new Error(message),{status})}
const str=(s,n,req=true)=>{check(typeof s==='string'&&s.trim().length<=n&&(!req||s.trim()));return s.trim()}
const imagePattern=/^[a-z0-9-]+\/[a-f0-9-]{36}$/
function media(value,slug,privateQR=false){
 if(!value)return ''
 const prefix=privateQR?'':'/api/imagen?id='
 const key=str(value,140).slice(prefix.length)
 check(value.startsWith(prefix+slug+'/')&&imagePattern.test(key),'Imagen no válida para este local.')
 return value
}
function branding(p,slug){
 const b={slug,custom:slug!=='yafrank'||p.custom===true}
 for(const [key,len] of Object.entries({name:44,type:32,headline:84,address:150,hours:96,phone:9,color:7,accent:7}))b[key]=str(p[key],len)
 check(/^9\d{8}$/.test(b.phone),'Escribe el WhatsApp peruano con nueve dígitos.')
 for(const k of ['color','accent'])check(/^#[\da-f]{6}$/i.test(b[k]),'Revisa los colores.')
 for(const k of ['logo','cover','photo1','photo2','photo3'])b[k]=media(p[k],slug)
 return b
}
export async function image(req,env){
 const key=new URL(req.url).searchParams.get('id')||''
 if(!imagePattern.test(key))return new Response(null,{status:404})
 const item=await env.BUCKET.get('public/'+key)
 if(!item)return new Response(null,{status:404})
 return new Response(item.body,{headers:{'Content-Type':item.httpMetadata.contentType,'X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=86400,immutable'}})
}
const load=(db,id)=>db.prepare('SELECT data,version FROM registro WHERE id=?').bind(id).first()
export async function control(req,env,dev=false){
 try{
  const db=env.DB,root=await load(db,'config'),owner=dev?'admin@example.com':env.YAF_ADMIN?.trim().toLowerCase()
  const [address,proof]=(req.headers.get('x-yaf-pin-proof')||'').split(':')
  check(root&&owner&&address===encodeURIComponent(owner)&&proof&&req.headers.get('sec-fetch-site')!=='cross-site','Acceso exclusivo del titular.',403)
  const lock=JSON.parse(root.data).primaryLock,secret=dev?'local-test-only':env.YAF_KEY
  check(lock,'Cambia tu PIN inicial en Mi perfil antes de administrar locales.',403)
  check((await gate(db,'personal:'+owner,secret,lock,null,proof)).allowed,'Vuelve a iniciar sesión con tu cuenta principal.',401)
  if(req.method==='GET'){
   const rows=await db.prepare("SELECT id, json_extract(data,'$.brand') brand,json_extract(data,'$.email') email,json_extract(data,'$.web.plan') plan,json_extract(data,'$.revision') revision,json_extract(data,'$.yape') yape FROM registro WHERE id='config' OR id GLOB 'shop:*:config' ORDER BY id").all()
   return response({shops:rows.results.map(r=>({...(r.brand?JSON.parse(r.brand):originalBrand),email:r.email||owner,plan:r.plan||'Premium',revision:r.revision||0,yape:r.yape||''}))})
  }
  const url=new URL(req.url),slug=url.searchParams.get('slug')
  check(slugOK(slug),'Usa un enlace de 3 a 45 letras minúsculas, dígitos y guiones.')
  if(url.searchParams.has('upload')){
   const size=Number(req.headers.get('content-length'))
   check(!size||size<=1200000,'La imagen supera el tamaño permitido.')
   const buf=new Uint8Array(await req.arrayBuffer())
   check(buf.length<=1200000&&buf.length>30,'Comprueba el tamaño de la imagen.')
   const sig=Array.from(buf.slice(0,8)).join(',')
   const mime=sig.startsWith('255,216,255,')?'image/jpeg':sig==='137,80,78,71,13,10,26,10'?'image/png':''
   check(mime,'Usa una foto JPG o PNG.')
   const key=slug+'/'+crypto.randomUUID(),qr=url.searchParams.get('upload')==='yape'
   await env.BUCKET.put((qr?'qr/':'public/')+key,buf,{httpMetadata:{contentType:mime}})
   return response({value:qr?key:'/api/imagen?id='+key})
  }
  check(req.headers.get('content-type')?.startsWith('application/json'))
  const p=await req.json(),id=configId(slug),row=await load(db,id)
  check(p&&typeof p==='object'&&plans.includes(p.plan),'Elige un plan.')
  const create=p.action==='create'
  check(create||p.action==='update')
  check(create?!row:!!row,create?'Ese enlace ya está registrado. Elige otro.':'No se encontró el restaurante.',409)
  const b=branding(p,slug)
  if(p.schedule){
   const {days,first,last}=p.schedule
   check(Array.isArray(days)&&days.length>0&&days.length<=7&&days.every(n=>Number.isInteger(n)&&n>=0&&n<7)&&Number.isInteger(first)&&Number.isInteger(last)&&first>=0&&last<=23&&first<=last,'Selecciona los días y revisa las horas de reserva.')
   b.schedule={days,first,last}
  }
  let m
  if(create){
   check(slug!=='yafrank')
   const email=str(p.email,150).toLowerCase()
   check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),'Revisa el correo del administrador.')
   check(/^\d{6}$/.test(p.pin)&&typeof p.pin==='string','Asigna un PIN temporal de seis dígitos.')
   m={...initial(slug),demo:false,count:0,menu:[],email,primaryLock:await lockPin(secret,p.pin),initialPin:true,tenant:slug}
   setup(m)
  }else{
   m=JSON.parse(row.data)
   check((m.revision||0)===p.revision,'Otra sesión editó este local. Actualiza la lista antes de continuar.',409)
   setup(m)
   if(plans.indexOf(p.plan)<plans.indexOf(m.web.plan)){
    check(!m.web.queue.some(q=>q.state==='Pendiente'||q.order&&!q.deleted&&(!q.paid||q.status!==3)),'Resuelve los pedidos y avisos pendientes antes de bajar el plan.')
    check(!m.web.reservations.some(r=>r.day>=today()&&r.state!=='Cancelada'),'Revisa las reservas vigentes antes de bajar el plan.')
    check(m.demo||!m.current,'Cierra la jornada antes de bajar de plan.')
   }
  }
  if(slug!=='yafrank')m.yape=media(p.yape,slug,true)
  m.brand=b;m.web.plan=p.plan;m.revision=(m.revision||0)+1
  setup(m)
  const data=JSON.stringify(m)
  const saved=await (create?db.prepare('INSERT OR IGNORE INTO registro(id,version,data) VALUES(?,1,?)').bind(id,data):db.prepare('UPDATE registro SET version=version+1,data=? WHERE id=? AND version=?').bind(data,id,row.version)).run()
  check(saved.meta.changes,'El restaurante cambió mientras guardabas. Revisa la lista y vuelve a intentarlo.',409)
  return response({shop:{...b,plan:m.web.plan,email:m.email,revision:m.revision,yape:m.yape||''}})
 }catch(e){return response({error:e.status?e.message:'No se pudo completar la operación. Revisa los datos e inténtalo de nuevo.'},e.status||500)}
}
