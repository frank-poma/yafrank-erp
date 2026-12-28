import {slugOK,scope,configId} from '../../brand.js'
import {gate,valid,lockPin} from './access.js'
import { initial, example, today } from '../../model.js';
import {setup,operate,staffView} from '../../digital.js'

const send = (v, status = 200) => Response.json(v, {
  status,
  headers: {
    'cache-control': 'private, no-store'
  }
});
const fail = (error, status = 400) => send({
  error
}, status);
const denied=()=>fail('Correo o PIN incorrecto. Verifica tus datos con el administrador.',401)
export async function handle(req,write,env,dev=false) {
  if(req.headers.get('sec-fetch-site')==='cross-site'||(write&&!req.headers.get('content-type')?.startsWith('application/json')))return fail('Solicitud no permitida.',403)
  let p=null
  if(write){
    try{ p=await req.json() }catch{return fail('Solicitud no válida.')}
    if(!p||typeof p.action!=='string')return fail('Solicitud no válida.')
  }
  const unlock=p?.action==='unlock'
  // A claimed address is only a lookup key. Authorization requires the matching
  // PIN or a short-lived random proof tied to this account and PIN generation.
  const [address,proof]=(req.headers.get('x-yaf-pin-proof')||'').split(':')
  let email
  try {email=(unlock?p.email:decodeURIComponent(address)).trim().toLowerCase()}catch{return denied()}
  if(!email||email.length>150||(!unlock&&!proof))return denied()
  const slug=req.headers.get('x-local')??'yafrank'
  if(!slugOK(slug))return denied()
  const root=slug==='yafrank',prefix=scope(slug),cfg=configId(slug)
  const db=env.DB,params=new URL(req.url).searchParams
  const load=id=>db.prepare('SELECT data,version FROM registro WHERE id=?').bind(id).first()
  const row=await load(cfg)
  if(!row&&!root)return denied()
  const m=row?JSON.parse(row.data):initial('principal')
  const adminEmail=root?(dev?'admin@example.com':env.YAF_ADMIN?.trim().toLowerCase()):m.email
  const secret=dev?'local-test-only':env.YAF_KEY
  if(!adminEmail||!secret)return fail('Falta configurar el acceso del equipo.',503)
  const primary=email===adminEmail
  if((!row&&!primary)||(!root&&!m.primaryLock))return denied()
  m.email=adminEmail
  const profile=primary?null:m.users.find(x=>x.email===email)
  const role=primary?0:profile?.role
  if(![0,1,2,3].includes(role)||(!primary&&!profile?.lock))return denied()
  const name=primary?'Administrador':profile.name
  const login=email
  if(primary&&!m.primaryLock&&!dev&&!valid(env.YAF_INITIAL))return fail('Falta configurar el PIN inicial.',503)
  const lock=primary?(m.primaryLock||await lockPin(secret,dev?'4385':env.YAF_INITIAL,'first-owner')):profile.lock
  const result=await gate(db,prefix+'personal:'+email,secret,lock,p,proof)
  if(result.proof){
    if(!row){
      const first=example(m)
      await db.batch([db.prepare("INSERT OR IGNORE INTO registro VALUES ('config',1,?)").bind(JSON.stringify(m)),db.prepare("INSERT OR IGNORE INTO registro VALUES (?,1,?)").bind('demo'+first.date,JSON.stringify(first))])
    }
    return send({proof:encodeURIComponent(email)+':'+result.proof})
  }
  if(result.status===401||!row)return denied()
  if(!result.allowed)return send(result,result.status||200)
  if(!write&&params.has('yape')){
    if(role>=2)return fail('Acceso restringido.',403)
    if(!root){
      if(!m.yape)return fail('Este local no configuró Yape.',404)
      const item=await env.BUCKET.get('qr/'+m.yape)
      if(!item)return fail('No se encontró el QR de este local.',404)
      const bytes=new Uint8Array(await item.arrayBuffer())
      let str=''
      for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
      return send({qr:'data:'+item.httpMetadata.contentType+';base64,'+btoa(str)})
    }
    const parts=[env.YAF_QR_0,env.YAF_QR_1,env.YAF_QR_2,env.YAF_QR_3,env.YAF_QR_4]
    if(!parts.every(Boolean))return fail('No está disponible el QR de Yape.',503)
    return send({qr:'data:image/png;base64,'+parts.join('')})
  }
  if(!role&&!write&&params.get('date')&&!/^\d{4}-\d{2}-\d{2}$/.test(params.get('date')))return fail('Fecha incorrecta.')
  setup(m)
  let v = row.version;
  const key = () => prefix+(m.demo ? 'demo' : 'real');
  const date = !write && !role && params.get('date') || m.current || today();
  if (!write && params.get('v') === String(v) && params.get('day') === today()) return send({
    unchanged: true
  });
  const saved = await load(key() + date);
  let d = saved ? JSON.parse(saved.data) : null;
  if (write) {

    if (p.version !== v) return fail('Hay cambios de otro usuario. Revisa el pedido y vuelve a intentarlo.', 409);
    if (role === 0 && p.view !== undefined && p.view !== 0) {
      if (![1, 2].includes(p.view)) return fail('Rol inválido.');
    }
    try {
      if(p.action==='changePin'){
        const next=await lockPin(secret,p.pin)
        if(primary){
          if(root&&p.pin===(dev?'4385':env.YAF_INITIAL))return fail('Elige un PIN diferente al inicial.')
          m.primaryLock=next;m.initialPin=false
        }
        else {profile.lock=next;profile.temporary=false}
      }else{
        if(p.action==='plans'&&(p.plan!==m.web.plan||m.web.plan!=='Premium'||!p.settings))return fail('Solo el superadministrador puede asignar planes.',403)
        if(!root&&!m.yape&&p.action==='pay'&&p.method==='Yape')return fail('Yape no está configurado.')
        const target=p.action==='user'?String(p.email).toLowerCase().trim():''
        const old=target&&m.users.find(x=>x.email===target)
        if(target){
          if(role||p.view)return fail('Acceso restringido.',403)
          if(target===adminEmail||target===m.email||target===email)return fail('Este correo ya tiene acceso.')
          if(old&&!p.edit&&!p.remove)return fail('Ya existe este correo. Edita su ficha en Equipo.')
          if(!p.remove&&(!old?.lock||p.pin)&&!valid(p.pin))return fail('Asigna un PIN de 4 a 6 dígitos.')
        }
        if((p.action==='respond'||p.requestId)&&role!==1)return fail('Solo meseros.',403)
        d=operate(m,d,{...p,self:email},role||p.view||0,name)
        if(target&&!p.remove){
          const added=m.users.find(x=>x.email===target)
          added.lock=p.pin?await lockPin(secret,p.pin):old.lock
          added.temporary=p.pin?true:!!old.temporary
        }
      }
    } catch (e) {
      return fail(e.message);
    }
    m.nonce = crypto.randomUUID();
    const batch = [db.prepare("UPDATE registro SET data=?,version=version+1 WHERE id=? AND version=?").bind(JSON.stringify(m),cfg,v)];
    if (d) batch.push(db.prepare("INSERT OR REPLACE INTO registro(id,version,data) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM registro WHERE id=? AND json_extract(data,'$.nonce')=?)").bind(key() + d.date, v + 1, JSON.stringify(d),cfg,m.nonce));
    const result = await db.batch(batch);
    if (!result[0].meta.changes) return fail('La jornada cambió. Vuelve a intentarlo.', 409);
    v++;
    if(p.action==='changePin')return send({locked:true})
  } else if ((await db.prepare("SELECT version FROM registro WHERE id=?").bind(cfg).first()).version !== v) return fail('Actualizando…', 409);
  const meta = role ? {
    menu: role === 1 ? m.menu : m.menu.filter(i=>i.active).map(({id,name,left,active})=>({id,name,left,active})),
    current: m.current,
    events: m.events.filter(x => x.for.includes(role)).map(x => ['open', 'close'].includes(x.action) ? {
      ...x,
      msg: x.action === 'open' ? 'Caja abierta' : 'Caja cerrada'
    } : x),
    tables: m.tables,
    demo: m.demo
  } : {...m,web:undefined,email:adminEmail,primaryLock:undefined,owner:undefined,nonce:undefined,
    users:m.users.filter(x=>x.email!==adminEmail).map(({email,name,role,lock})=>({email,name,role,ready:!!lock}))};
  delete meta.yape
  meta.digital=staffView(m,role)
  if(role===3){
    meta.events=[];meta.menu=[]
    if(d)d={date:d.date,closed:d.closed,orders:m.web.plan!=='Premium'?[]:d.orders.filter(o=>!o.deleted&&o.driver===email&&o.channel==='Delivery'&&o.status<3).map(({id,customer,address,phone,status,route})=>({id,customer,address,phone,status,route}))}
  }else if (role && d) d = {
    date: d.date,
    closed: d.closed,
    orders: d.orders.filter(o => !o.deleted).map(o => role === 2 ? {
      id: o.id,
      table:o.table,channel:o.channel,customer:o.customer,
      status: o.status,
      at: o.at,
      servedAt: o.servedAt,
      note: o.note,
      items: o.items.map(({
        name,
        id,
        q
      }) => ({
        name,
        id,
        q
      }))
    } : o)
  };
  return send({
    version: v,
    meta,
    role,
    name, login, superadmin:root&&primary, temporary:primary?(!m.primaryLock||!!m.initialPin):!!profile.temporary,
    day: d,
    today: today()
  });
}
