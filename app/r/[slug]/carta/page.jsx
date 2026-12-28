
import Component from '../../../carta/Carta'
import LocalProvider from '../../../Local'
import {shop,meta} from '../../../shop'
export const dynamic='force-dynamic'
export async function generateMetadata({params}){return {...await meta((await params).slug,'Carta digital')}}
export default async function LocalPage({params}){
 return <LocalProvider brand={await shop((await params).slug)}><Component/></LocalProvider>
}
