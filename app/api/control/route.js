import {env} from 'cloudflare:workers'
import {control} from './service.js'
export const dynamic='force-dynamic'
export function GET(req){return control(req,env,import.meta.env.DEV)}
export function POST(req){return control(req,env,import.meta.env.DEV)}
