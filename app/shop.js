import {env} from 'cloudflare:workers'
import {notFound} from 'next/navigation'
import {configId,originalBrand,slugOK} from './brand.js'
export async function shop(slug){
 if(!slugOK(slug))notFound()
 const r=await env.DB.prepare("SELECT json_extract(data,'$.brand') brand,json_extract(data,'$.yape') IS NOT NULL AND json_extract(data,'$.yape')!='' AS pay FROM registro WHERE id=?").bind(configId(slug)).first()
 if(slug!=='yafrank'&&!r?.brand)notFound()
 const b=r?.brand?JSON.parse(r.brand):originalBrand
 return {...(b.custom?b:originalBrand),hasYape:slug==='yafrank'||!!r?.pay}
}
export async function meta(slug,label=''){
 const b=await shop(slug)
 return {title:[b.name,label||b.headline].join(' · '),description:b.type+' · '+b.address,icons:{icon:b.logo||(slug==='yafrank'?'/favicon.svg':'/local.svg')},referrer:'no-referrer'}
}
