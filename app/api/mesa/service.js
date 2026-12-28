import {slugOK,configId,scope} from '../../brand.js'
import {initial,today} from '../../model.js'
import {guestAction,guestView} from '../../digital.js'
const send=(v,status=200)=>Response.json(v,{status,headers:{'cache-control':'private, no-store'}})
export async function handle(req,write,env){
 const id=req.headers.get('x-guest'),code=req.headers.get('x-table')||''
 if(!/^[a-f0-9-]{36}$/.test(id)||req.headers.get('sec-fetch-site')==='cross-site'||write&&!req.headers.get('content-type')?.startsWith('application/json'))return send({error:'Sesión inválida.'},403)
 const db=env.DB,load=k=>db.prepare('SELECT data,version FROM registro WHERE id=?').bind(k).first()
 const slug=req.headers.get('x-local')??'yafrank'
 if(!slugOK(slug))return send({error:'Local inválido.'},400)
 const row=await load(configId(slug))
 if(!row&&slug!=='yafrank')return send({error:'Local no encontrado.'},404)
 const m=row?JSON.parse(row.data):initial('principal')
 const saved=m.current&&await load(scope(slug)+(m.demo?'demo':'real')+m.current),d=saved?JSON.parse(saved.data):null
 if(write){
  if(!row)return send({error:'El restaurante aún no habilitó este servicio.'},409)
  try{
   const body=await req.text()
   if(body.length>4200)throw Error('Solicitud demasiado larga.')
   const p=JSON.parse(body)
   if(!p||typeof p.action!=='string')throw Error('Solicitud inválida.')
   if(m.tenant&&!m.yape&&p.method==='Yape')throw Error('El local no tiene Yape habilitado.')
   guestAction(m,d,id,code,p)
  }catch(e){return send({error:e instanceof TypeError?'Revisa los datos.':e.message},400)}
  const data=JSON.stringify(m)
  if(data.length>1450000)return send({error:'Servicio ocupado. Consulta al personal.'},503)
  const res=await db.prepare("UPDATE registro SET data=?,version=version+1 WHERE id=? AND version=?").bind(data,configId(slug),row.version).run()
  if(!res.meta.changes)return send({error:'Hubo cambios. Revisa y vuelve a intentar.'},409)
 }
 return send(guestView(m,d,id,code,new URL(req.url).searchParams.get('date')||today()))
}
