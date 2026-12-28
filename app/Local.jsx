'use client'
import {createContext,useContext} from 'react'
import {originalBrand,theme} from './brand'
const Local=createContext(originalBrand)
export const useLocal=()=>useContext(Local)
export default function LocalProvider({brand,children}){
 return <Local.Provider value={brand}><div className={brand.custom?'personal':'standard'} style={brand.custom?theme(brand):{}}>{children}</div></Local.Provider>
}
