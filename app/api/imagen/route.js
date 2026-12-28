import {env} from 'cloudflare:workers'
import {image} from '../control/service.js'
export const dynamic='force-dynamic'
export function GET(req){return image(req,env)}
