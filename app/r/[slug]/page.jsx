import Showcase from '../../Showcase'
import {shop,meta} from '../../shop'
import {notFound} from 'next/navigation'
export const dynamic='force-dynamic'
export async function generateMetadata({params}){return meta((await params).slug)}
export default async function Home({params}){
 const {slug}=await params
 if(slug==='yafrank')notFound()
 return <Showcase b={await shop(slug)}/>
}
