import '../../../globals.css'
import Component from '../../../Staff'
import LocalProvider from '../../../Local'
import {shop,meta} from '../../../shop'
export const dynamic='force-dynamic'
export async function generateMetadata({params}){return {...await meta((await params).slug,'Acceso del equipo'),robots:{index:false,follow:false}}}
export default async function LocalPage({params}){
 return <LocalProvider brand={await shop((await params).slug)}><Component/></LocalProvider>
}
