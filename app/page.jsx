import Original from './Original'
import Showcase from './Showcase'
import {shop,meta} from './shop'
export const dynamic='force-dynamic'
export function generateMetadata(){return meta('yafrank')}
export default async function Home(){
 const b=await shop('yafrank')
 return b.custom?<Showcase b={b}/>:<Original/>
}
