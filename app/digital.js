import {dishes} from './catalog.js'
import {today,total,remaining,summary,methods,money} from './model.js'
import {apply} from './logic.js'
const check=(ok,msg='Revisa los datos.')=>{if(!ok)throw Error(msg)}
const text=(s,n=60,required=true)=>{check(typeof s==='string'&&s.trim().length<=n&&(!required||s.trim()));return s.trim()}
const num=(v,min=0,max=99999)=>{check(Number.isInteger(v)&&v>=min&&v<=max);return v}
const uuid=()=>crypto.randomUUID()
const dayMs=86400000
export const plans=['Basic','Plus','Premium']
export const requests=['Llamar al mesero','Solicitar cubiertos','Pedir la cuenta','Solicitar el pago']
export const survey=['Comida','Atención del mesero','Espera','Limpieza','Experiencia general']
export const slots=['10:00','11:00','12:00','13:00','14:00','15:00','16:00']
export function setup(m){
 const w=m.web??={plan:m.tenant?'Basic':'Premium',codes:[],queue:[],reservations:[],members:[],reviews:[],
  settings:{zones:[],minutes:35,promo:'',offer:0,fifth:10,redeem:120,referral:10,drink:'Chicha morada',capacity:4}}
 if(m.tenant){for(const item of m.menu)item.digitalId=item.id}
 else if(w.plan!=='Basic')for(const dish of dishes){
  if(m.menu.some(x=>x.digitalId===dish.id))continue
  const item=m.menu.find(x=>x.name===dish.name&&x.price===dish.price&&x.digitalId==null)
  if(item)item.digitalId=dish.id
  else m.menu.push({digitalId:dish.id,name:dish.name,id:m.menu.length,category:'Carta web',active:true,price:dish.price})
 }
 w.codes=w.codes.slice(0,m.tables)
 return w
}
function menu(m){
 if(m.tenant)return m.menu.filter(i=>i.active).map(i=>({id:i.id,name:i.name,price:i.price,type:i.category,left:i.left,detail:i.detail||'',src:i.src||''}))
 return dishes.map(d=>{
  const i=m.menu.find(i=>i.digitalId===d.id)
  return {...d,...i&&{name:i.name,price:i.price,left:i.active?i.left:0}}
 })
}
function windows(m){
 const hours=m.brand?.schedule
 return hours?Array.from({length:hours.last-hours.first+1},(_,i)=>String(i+hours.first).padStart(2,'0')+':00'):slots
}
function validTime(m,date,time){
 const t=Date.parse(date+'T'+time+':00-05:00')
 return /^\d{4}-\d{2}-\d{2}$/.test(date)&&windows(m).includes(time)&&t>Date.now()&&t<Date.now()+dayMs*31&&(m.brand?.schedule?.days||[1,2,3,4,5,6]).includes(new Date(date+'T12:00:00Z').getUTCDay())&&new Date(date+'T12:00:00Z').toISOString().slice(0,10)===date
}
function tableFor(m,day,time){
 const taken=m.web.reservations.filter(x=>x.day===day&&x.time===time&&x.state!=='Cancelada')
 return Array.from({length:m.tables},(_,i)=>i+1).find(n=>!taken.some(x=>x.table===n))
}
const tableOf=(w,code)=>code?w.codes.findIndex(x=>x&&x===code)+1:0
const open=(m,d)=>!!(d&&!d.closed&&m.current===today()&&d.date===m.current)
const waiter=m=>m.users.some(u=>u.role===1&&u.lock)
const clean=({guest,draft,...x})=>x
const member=(w,id)=>w.members.find(x=>x.guest===id)
export function guestView(m,d,id,code,date){
 const w=setup(m),premium=w.plan==='Premium',me=member(w,id)
 return {menu:menu(m),plan:w.plan,table:w.plan!=='Basic'?tableOf(w,code):0,
  demo:m.demo,open:open(m,d),waiter:waiter(m),today:today(),settings:premium?w.settings:null,
  scheduled:premium?windows(m).filter(t=>validTime(m,date,t)):[],
  times:premium?windows(m).filter(t=>validTime(m,date,t)&&tableFor(m,date,t)):[],
  mine:w.queue.filter(x=>x.guest===id).slice(0,24).map(clean),
  bookings:w.reservations.filter(x=>x.guest===id).map(clean),
  club:premium&&me?clean(me):null}
}
export function staffView(m,role){
 const w=m.web,base={plan:w.plan}
 if(role===1)return {...base,inbox:w.queue.filter(x=>x.state==='Pendiente').map(x=>({...clean(x),draft:x.draft})),
  drivers:m.users.filter(x=>x.role===3).map(x=>({name:x.name,email:x.email}))}
 if(role!==0)return base
 return {...base,codes:w.codes,settings:w.settings,bookings:w.reservations.map(clean),reviews:w.reviews}
}
function prune(w){
 const now=Date.now()
 w.queue=w.queue.filter(x=>x.at>now-dayMs*10||x.at>now-dayMs*33&&x.when||x.order&&!x.paid&&!x.deleted)
 w.reservations=w.reservations.filter(x=>Date.parse(x.day)>now-dayMs*10)
}
function contact(p){
 const phone=text(p.phone,18)
 check(/^\+?\d[\d -]{6,16}$/.test(phone),'Revisa el teléfono.')
 return {customer:text(p.customer),phone}
}
export function guestAction(m,d,id,code,p){
 const w=setup(m),s=w.settings,table=tableOf(w,code),premium=w.plan==='Premium',me=member(w,id)
 const now=Date.now(),mine=w.queue.filter(x=>x.guest===id),prior=mine.find(x=>x.id===p.id)
 prune(w)
 if(p.action==='cancel'){
  const b=w.reservations.find(x=>x.guest===id&&x.id===p.id)
  check(b);b.state='Cancelada';return
 }
 check(w.plan!=='Basic','Esta opción no está activa.')
 if(p.action==='join'){
  check(premium&&!me&&w.members.length<1200)
  const birth=text(p.birth,10)
  check(/^\d{4}-\d\d-\d\d$/.test(birth)&&birth<today()&&Number.isFinite(Date.parse(birth)))
  const ref=text(p.ref||'',10,false).toUpperCase()
  check(!ref||w.members.some(x=>x.code===ref),'Código de referido inválido.')
  w.members.push({guest:id,code:uuid().slice(0,8).toUpperCase(),birth:birth.slice(5),points:0,visits:0,ref})
  return
 }
 if(p.action==='review'){
  check(premium&&prior?.paid&&!prior.reviewed&&Array.isArray(p.scores)&&p.scores.length===5)
  w.reviews.unshift({day:today(),scores:p.scores.map(x=>num(x,1,5)),comment:text(p.comment,250,false)})
  w.reviews.length=Math.min(w.reviews.length,300);prior.reviewed=true;return
 }
 if(p.action==='reserve'){
  check(premium&&validTime(m,p.day,p.time),'Elige un horario disponible.')
  check(w.reservations.length<300&&w.reservations.filter(x=>x.guest===id&&x.day>=today()&&x.state!=='Cancelada').length<3,'Límite de reservas alcanzado.')
  const n=tableFor(m,p.day,p.time)
  check(n,'Este horario se acaba de ocupar.')
  w.reservations.unshift({guest:id,id:uuid(),...contact(p),day:p.day,time:p.time,table:n,people:num(p.people,1,s.capacity),note:text(p.note,160,false),state:'Por confirmar'})
  return
 }
 check(waiter(m),'Aún no hay un mesero habilitado. Consulta por WhatsApp.')
 check(!code||table,'Escanea el QR vigente de tu mesa.')
 if(w.queue.length>=600)w.queue=w.queue.filter((x,i)=>i<400||x.state==='Pendiente'||x.order&&!x.deleted&&(!x.paid||x.status!==3))
 check(w.queue.length<600&&mine.filter(x=>x.state==='Pendiente').length<6,'Espera a que te atiendan.')
 const entry={guest:id,id:uuid(),table,at:now,state:'Pendiente'}
 if(p.action==='service'){
  check(table&&open(m,d)&&requests.includes(p.kind),'La atención en mesa no está disponible.')
  check(!mine.some(x=>x.table===table&&x.kind===p.kind&&x.state==='Pendiente'),'El mesero ya tiene tu solicitud.')
  entry.kind=p.kind
  if(p.kind===requests[3]){
   check(methods.includes(p.method))
   const o=prior?.table===table&&d.orders.find(o=>o.webId===prior.id&&!o.deleted&&!o.paid)
   if(p.id)check(o,'Revisa el saldo pendiente.')
   entry.method=p.method
   if(o)Object.assign(entry,{orderRef:o.id,amount:num(p.amount,1,remaining(o)),tip:num(p.tip,0,100000),concept:text(p.concept,240,false)})
  }
 }else{
  check(p.action==='send'&&(table||premium))
  check(Array.isArray(p.items)&&p.items.length&&p.items.length<=(m.tenant?100:9)&&new Set(p.items.map(i=>i.id)).size===p.items.length)
  check(!mine.some(x=>x.kind==='Pedido'&&now-x.at<5000),'Pedido reciente. Consulta el seguimiento.')
  const cart=p.items.map(x=>{
   const item=m.menu.find(i=>i.digitalId===num(x.id,0,m.tenant?100000:8)&&i.active)
   check(item&&x.price===item.price&&(item.left==null||item.left>=x.q),'Cambiaron los precios o las porciones. Revisa la carta.')
   return {id:item.id,digitalId:x.id,name:item.name,price:item.price,q:num(x.q,1,20)}
  })
  const channel=table?'Salón':p.channel
  check(table||['Delivery','Para llevar'].includes(channel))
  const draft={table,items:cart,channel,note:text(p.note,260,false)}
  let fee=0
  if(!table){
   Object.assign(draft,contact(p))
   check(methods.includes(p.method));entry.method=p.method
   if(channel==='Delivery'){
    const zone=s.zones.find(x=>x.name===p.zone)
    check(zone,'Elige una zona habilitada.')
    draft.address=text(zone.name+' · '+text(p.address,130),180);fee=zone.fee
   }
   if(p.day){
    check(validTime(m,p.day,p.time),'Elige otra hora de atención.')
    entry.when=p.day+' '+p.time
   }
  }
  check(entry.when||open(m,d),'La caja está cerrada. Programa tu pedido o consulta por WhatsApp.')
  const base=total({items:cart})
  let discount=premium?Math.floor(base*s.offer/100):0
  if(p.reward){
   check(!entry.when,'Los beneficios se canjean en pedidos para ahora.')
   check(premium&&me&&!mine.some(x=>x.reward&&!x.deleted&&!x.paid&&x.state!=='Rechazado'),'Ya tienes un beneficio pendiente.')
   if(p.reward==='Canje'){
    check(me.points>=s.redeem);entry.cost=s.redeem;discount=cart[0].price
   }else if(p.reward==='Visita'){
    check(me.visits%5===4&&me.last!==today());discount=Math.floor(base*s.fifth/100)
   }else{
    check(p.reward==='Cumpleaños'&&me.birth===today().slice(5)&&me.year!==today().slice(0,4)&&!entry.when)
    draft.note+=' · Cortesía: '+s.drink
   }
   entry.reward=p.reward
  }
  check(p.expected===base+fee-discount,'El total cambió. Vuelve a revisar tu pedido.')
  Object.assign(entry,{kind:'Pedido',channel,draft,items:cart,fee,discount,total:p.expected,balance:p.expected})
 }
 w.queue.unshift(entry)
}

export function syncOrders(m,d){
 if(!d)return
 const w=m.web
 for(const o of d.orders){
  if(!o.webId)continue
  if(o.paid||o.deleted)for(const request of w.queue){
   if(request.orderRef===o.id&&request.state==='Pendiente')request.state=o.deleted?'Rechazado':'Atendido'
  }
  const x=w.queue.find(y=>y.id===o.webId)
  if(!x)continue
  Object.assign(x,{order:o.id,paid:!!o.paid,status:o.status,total:total(o),balance:remaining(o),deleted:!!o.deleted,route:o.route})
  const me=member(w,x.guest)
  if(!me)continue
  const ref=w.members.find(y=>y.code===me.ref)
  if(o.paid&&!x.credit&&w.plan==='Premium'){
   const points=Math.floor((total(o)-(o.tip||0)-(o.fee||0))/100)
   const visit=me.last!==d.date,refBonus=visit&&!me.visits&&ref?w.settings.referral:0
   x.credit={points,visit,bonus:refBonus,previous:me.last}
   if(ref)ref.points+=refBonus
   me.points+=points+refBonus
   if(visit){me.visits++;me.last=d.date}
  }
  if(!o.paid&&x.credit){
   const {points,bonus,visit,previous}=x.credit
   me.points-=points+bonus
   if(ref)ref.points-=bonus
   if(visit){me.visits--;me.last=previous}
   delete x.credit
  }
  if(o.deleted&&x.reward){
   if(x.cost)me.points+=x.cost
   if(x.reward==='Cumpleaños')delete me.year
   delete x.reward
  }
 }
}
export function operate(m,d,p,role,who){
 const w=setup(m)
 if(p.action==='plans'){
  check(role===0&&plans.includes(p.plan))
  check(p.plan===w.plan||!w.queue.some(x=>x.state==='Pendiente'||x.order&&!x.paid&&!x.deleted),'Resuelve los pedidos y avisos antes de cambiar de plan.')
  w.plan=p.plan
  if(p.settings){
   const s=p.settings
   check(Array.isArray(s.zones)&&s.zones.length<=12)
   w.settings={zones:s.zones.map(z=>({name:text(z.name,35),fee:num(z.fee)})),promo:text(s.promo,140,false),offer:num(s.offer,0,80),minutes:num(s.minutes,5,180),
    referral:num(s.referral,0,100),redeem:num(s.redeem,1,10000),fifth:num(s.fifth,1,90),drink:text(s.drink,25),capacity:num(s.capacity,1,20)}
  }
  setup(m)
 }else if(p.action==='codes'){
  check(!role&&w.plan!=='Basic')
  w.codes=Array.from({length:m.tables},(_,i)=>!w.codes[i]||p.table===i+1?uuid():w.codes[i])
 }else if(p.action==='booking'){
  check(!role&&['Confirmada','Cancelada'].includes(p.state))
  const b=w.reservations.find(x=>x.id===p.id&&x.state!=='Cancelada')
  check(b);b.state=p.state
 }else if(p.action==='respond'){
  check(role===1,'Solo meseros.')
  const x=w.queue.find(y=>y.id===p.id&&y.state==='Pendiente')
  check(x,'Solicitud ya atendida.')
  if(!p.reject&&x.draft){
   check(open(m,d)&&(!x.when||x.when.startsWith(today())),'Acepta el pedido en la jornada indicada.')
   check(x.items.every(i=>m.menu.some(y=>y.id===i.id&&y.price===i.price&&y.active&&y.name===i.name)),'La carta cambió. Rechaza el pedido para que el cliente lo revise.')
   const me=member(w,x.guest)
   if(x.cost){check(me.points>=x.cost);me.points-=x.cost}
   if(x.reward==='Cumpleaños')me.year=today().slice(0,4)
   d=apply(m,d,{...x.draft,action:'order'},1,who)
   const o=d.orders[0]
   Object.assign(o,{webId:x.id,fee:x.fee,discount:x.discount,preferred:x.method})
   if(!total(o)){o.paid='Cortesía';o.payAt=Date.now()}
   m.days[d.date]=summary(d)
  }
  x.state=p.reject?'Rechazado':x.draft?'Aceptado':'Atendido'
  delete x.draft
 }else if(p.action==='assign'||p.action==='route'){
  const o=d?.orders.find(x=>x.id===p.id&&!x.deleted&&x.channel==='Delivery'&&x.status<3)
  check(o&&!d.closed&&w.plan==='Premium')
  if(p.action==='assign'){
   check((role===1||role===0)&&m.users.some(u=>u.role===3&&u.email===p.driver))
   o.driver=p.driver
  }else{
   check(role===3&&o.driver===p.self&&o.status===2)
   if(!o.route)o.route=true
   else d=apply(m,d,{action:'status',id:o.id,status:3},1,who)
  }
 }else{
  if(p.action==='close')check(!w.queue.some(x=>x.state==='Pendiente'&&(!x.when||x.when.startsWith(today()))),'El mesero debe resolver las solicitudes pendientes.')
  if(p.action==='pay'&&p.requestId){
   const r=w.queue.find(x=>x.id===p.requestId&&x.orderRef===p.id&&x.state==='Pendiente')
   check(role===1&&r,'Solicitud ya atendida.')
   check(p.amount===r.amount+r.tip&&p.tip===r.tip&&p.method===r.method,'El importe o método difiere de la solicitud. Para cambiarlo, usa el cobro normal del pedido.')
   r.state='Atendido'
  }
  if(p.action==='user'&&p.role===3&&!p.remove)check(w.plan==='Premium','Reparto requiere el plan Premium.')
  if(p.action==='tables')check(!w.reservations.some(x=>x.state!=='Cancelada'&&x.day>=today()&&x.table>p.tables),'Revisa primero las reservas de estas mesas.')
  d=apply(m,d,p,role,who)
  if(p.action==='menu'&&m.tenant)setup(m)
  if(p.action==='start'){w.queue=[];w.reservations=[];w.reviews=[];w.members=[]}
  if(p.action==='tables')w.codes=w.codes.slice(0,m.tables)
 }
 syncOrders(m,d)
 return d
}
