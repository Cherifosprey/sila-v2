import { createHmac, timingSafeEqual } from 'node:crypto'
export const PREFIX_GNAKRY='SILA-GP-'
export const estGnakry=(reference:string)=>reference.startsWith(PREFIX_GNAKRY)
export const idStocke=(id:string)=>'gnakrypay:'+id
export function signatureGnakry(raw:Buffer, signature:string|null, secret:string) {
  if(!secret || !signature || !/^sha256=[a-f0-9]{64}$/.test(signature)) return false
  const expected='sha256='+createHmac('sha256',secret).update(raw).digest('hex')
  return timingSafeEqual(Buffer.from(expected),Buffer.from(signature))
}
export function montantEntier(v:unknown):string|null {
  if(typeof v==='number' && Number.isSafeInteger(v) && v>0) return String(v)
  if(typeof v==='string' && /^[1-9][0-9]{0,17}$/.test(v)) return v
  return null
}
export function urlCheckout(v:unknown):string|null {
  if(typeof v!=='string') return null
  try {const u=new URL(v);return u.protocol==='https:' && !u.username && !u.password && !u.port && (u.hostname==='gnakrypay.com'||u.hostname.endsWith('.gnakrypay.com'))?u.toString():null}catch{return null}
}
// Provisional field mapping, to confirm against Checkout and Webhooks reference.
export function lireCheckout(v:unknown) {
  if(!v||typeof v!=='object') return null
  const p=v as Record<string,unknown>
  const id=p.payment_id
  const url=urlCheckout(p.checkout_url)
  if(typeof id!=='string'||!id||id.length>150||!url)return null
  return {operation_id:idStocke(id),payment_url:url,payment_methods:[] as string[]}
}
export function lireNotification(raw:unknown,event:string|null) {
  if(!raw||typeof raw!=='object')return null
  const p=raw as Record<string,unknown>
  const status=event==='payment.success'?'success':event==='payment.failed'?'failed':event==='payment.expired'?'expired':null
  if(!status||p.payment_status!==status||typeof p.payment_id!=='string'||!p.payment_id||p.payment_id.length>150||typeof p.reference!=='string'||!estGnakry(p.reference))return null
  const montant=montantEntier(p.amount)
  if(!montant||p.currency!=='GNF')return null
  return {reference:p.reference,id:idStocke(p.payment_id),montant,status}
}
