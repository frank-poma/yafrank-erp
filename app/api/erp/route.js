import { env } from 'cloudflare:workers'
import { handle } from './service.js'
export const dynamic = 'force-dynamic'
export function GET(req) { return handle(req,false,env,import.meta.env.DEV) }
export function POST(req) { return handle(req,true,env,import.meta.env.DEV) }
