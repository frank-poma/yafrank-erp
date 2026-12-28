import { PDFDocument, rgb, LineCapStyle } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import { fish,waves } from './mark.js'
import { money,total,clock } from './model.js'

// One layout, in points, for screen, print and PDF. 80 mm wide with 5 mm margins.
const width=80*72/25.4, left=15, right=width-left, center=width/2
const navy='#102f40',muted='#47606a',light='#bdd1d0',mint='#e4f5f1'
const color=s=>rgb(...[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255))
export async function createReceipt(order,fonts,brand,logoBytes){
 const custom=!!brand?.custom
 const label=custom?brand.name:'YAFRANK'
 const teal=custom&&parseInt(brand.color.slice(3,5),16)<135?brand.color:'#00736c'
 const doc=await PDFDocument.create()
 doc.registerFontkit(fontkit)
 const [regular,bold]=await Promise.all(fonts.map(bytes=>doc.embedFont(bytes,{subset:false})))
 const logo=logoBytes?await (logoBytes[0]===137?doc.embedPng(logoBytes):doc.embedJpg(logoBytes)):null
 const number=String(order.id).padStart(3,'0')
 const stamp=new Date(order.at-18000000).toISOString().slice(0,10)
 const date=stamp.split('-').reverse().join('/')
 const name=(custom?brand.slug:'YAFRANK')+'-'+stamp+'-pedido-'+number+'.pdf'
 doc.setTitle(label+' · Boleta de prueba #'+number)
 doc.setAuthor(label+' · '+(custom?brand.type:'Cevichería'))
 doc.setSubject('Cuenta de consumo sin valor fiscal')
 const pages=[]
 let page,y
 const measure=(s,size,b)=> (b?bold:regular).widthOfTextAtSize(s,size)
 function write(str,x,at,size=9,b=false,fill=navy,align='left',max=right-left){
   const len=measure(str,size,b)
   if(len>max)size*=max/len
   x-=Math.min(max,len)*(align==='right'?1:align==='center'?0.5:0)
   page.parts.push({kind:'text',str,x,y:at,size,b,fill})
 }
 function rect(x,y,w,h,fill){page.parts.push({kind:'rect',x,y,w,h,fill})}
 function rule(top,dash=false){
   if(dash){for(let x=left;x<right-1;x+=4)rect(x,top,2,.65,light)}
   else rect(left,top,right-left,.6,light)
 }
 function wrap(text,max,size,b){
   const lines=[]
   let line=''
   for(const word of text.normalize('NFC').trim().split(/\s+/)){
     const next=line?line+' '+word:word
     if(measure(next,size,b)<=max){line=next;continue}
     if(line)lines.push(line)
     line=''
     for(const c of word){
       if(line&&measure(line+c,size,b)>max){lines.push(line);line=''}
       line+=c
     }
   }
   if(line)lines.push(line)
   return lines
 }
 function header(){
   page={width,parts:[]};pages.push(page)
   if(custom){
    if(logo){
     const {width:w,height:h}=logo.scaleToFit(38,38)
     page.parts.push({kind:'image',x:left+(38-w)/2,y:28-h/2,w,h,fill:teal,str:brand.logo})
    }
    const pos=logo?center+22:center
    write(label,pos,28,14,true,navy,'center',right-left-(logo?44:0))
    write(brand.type,pos,41,8,true,navy,'center',right-left-(logo?44:0))
   }else{
   page.parts.push({kind:'logo',x:center-55,y:12,k:.68,fill:teal})
   write('YAFRANK',center-12,31,15.4,true)
   write('C E V I C H E R Í A',center-11,41,7.05,true,teal)
   }
   rule(56,true)
   write('BOLETA DE PRUEBA',center,73,10.3,true,navy,'center')
   write('Sin valor fiscal',center,85,8.2,false,muted,'center')
   write('Pedido #'+number,left,107,9,true,navy,'left',93)
   write(date+'   '+clock(order.at),right,107,8,false,muted,'right')
   const channel=order.table?'Salón   /   Mesa '+String(order.table).padStart(2,'0'):order.channel
   write(channel,left,121,8.8,true,teal)
   y=128
   if(order.customer)for(const line of wrap(order.customer,right-left,8.5,false)){
     write(line,left,y+6,8.5,false,muted);y+=11
   }
   rule(y+3)
   write('DETALLE',left,y+16,7.2,true,muted)
   write('IMPORTE',right,y+16,7.2,true,muted,'right')
   rule(y+22);y+=22
 }
 header()
 for(const [i,item] of order.items.entries()){
   const price=money(item.q*item.price)
   const lines=wrap(item.name, right-left-Math.min(78,measure(price,8.7,true))-8,9,true)
   const height=28+lines.length*11
   if(y+height+(i===order.items.length-1?170:26)>1050){
     write('Continúa en la siguiente página',center,y+14,8,false,muted,'center')
     page.height=y+28;header()
   }
   write(price,right,y+15,8.7,true,navy,'right',78)
   for(const line of lines){write(line,left,y+15,9,true);y+=11}
   write(item.q+' × '+money(item.price),left,y+17,8.1,false,muted)
   y+=28
   if(i<order.items.length-1)rule(y,true)
 }
 for(const [label,value] of [['Envío',order.fee],['Descuento',-order.discount],['Propina',order.tip]]){
   if(value){write(label,left,y+10,9,true);write(money(value),right,y+10,9,true,navy,'right');y+=15}
 }

 rect(left,y+2,right-left,32,mint)
 write('TOTAL',left+8,y+22,10,true,teal)
 write(money(total(order)),right-8,y+23,14,true,navy,'right',134)
 write('Estado de pago',left,y+51,8.4,false,muted)
 write(order.paid?'Pagado · '+order.paid:'Por cobrar',right,y+51,8.6,true,order.paid?teal:'#8a4a0a','right')
 rule(y+63,true)
 write('¡Gracias por tu visita!',center,y+82,10,true,navy,'center')
 write('Documento interno de prueba',center,y+96,7.6,false,muted,'center')
 page.height=y+112
 for(const {height,parts} of pages){
   const pg=doc.addPage([width,height])
   for(const p of parts){
     const x=p.x,base=height-p.y,ink=color(p.fill)
     if(p.kind==='text')pg.drawText(p.str,{x,y:base,size:p.size,font:p.b?bold:regular,color:ink})
     if(p.kind==='rect')pg.drawRectangle({x,y:base-p.h,width:p.w,height:p.h,color:ink})
     if(p.kind==='image')pg.drawImage(logo,{x,y:base-p.h,width:p.w,height:p.h})
     if(p.kind==='logo'){
       const opts={x,y:base,scale:p.k}
       pg.drawSvgPath(fish,{...opts,color:ink})
       pg.drawCircle({x:x+42*p.k,y:base-19*p.k,size:2.6*p.k,color:rgb(1,1,1)})
       pg.drawSvgPath(waves,{...opts,borderColor:ink,borderWidth:3.5,borderLineCap:LineCapStyle.Round})
     }
   }
 }
 return {name,pages,bytes:await doc.save()}
}
