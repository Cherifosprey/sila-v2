import { NextResponse } from 'next/server'
import { signatureGnakry, lireNotification } from '@/lib/gnakrypay-protocole'
import { gnakryConfigure } from '@/lib/server/gnakrypay'
import { appliquerStatut, paiementParReference } from '@/lib/server/paiements'
import { journaliser } from '@/lib/server/integrations'

export async function POST(req:Request) {
  if(!gnakryConfigure())return NextResponse.json({erreur:'Intégration de test non activée.'},{status:503})
  const raw=Buffer.from(await req.arrayBuffer())
  if(raw.length>128000)return NextResponse.json({erreur:'Corps trop volumineux.'},{status:413})
  if(!signatureGnakry(raw,req.headers.get('x-gnakrypay-signature'),process.env.GNAKRYPAY_WEBHOOK_SECRET||''))return NextResponse.json({erreur:'Signature invalide.'},{status:401})
  const event=req.headers.get('x-gnakrypay-event')
  if(!['payment.success','payment.failed','payment.expired'].includes(event||''))return NextResponse.json({ok:true,ignore:true})
  let payload:unknown
  try{payload=JSON.parse(raw.toString('utf8'))}catch{return NextResponse.json({erreur:'JSON invalide.'},{status:400})}
  const n=lireNotification(payload,event)
  if(!n)return NextResponse.json({erreur:'Notification non reconnue ou incomplète.'},{status:422})
  const paiement=await paiementParReference(n.reference)
  if(!paiement)return NextResponse.json({ok:true,ignore:true})
  // Must match the previously created test operation, exact amount, and currency.
  if(paiement.environnement!=='test'||paiement.reference_ccp!==n.id||paiement.devise!=='GNF'||String(paiement.montant_gnf)!==n.montant)return NextResponse.json({erreur:'Transaction non concordante.'},{status:422})
  const r=await appliquerStatut(paiement,n.status,{montant:Number(n.montant),referenceCcp:n.id})
  await journaliser('gnakrypay','webhook',r.ok?'succes':'erreur','Notification '+event+' · '+n.reference)
  return NextResponse.json({ok:r.ok},{status:r.ok?200:422})
}
