import 'server-only'
import { lireCheckout, montantEntier } from '@/lib/gnakrypay-protocole'
export function gnakryConfigure(){
  return process.env.GNAKRYPAY_MODE==='test' && /^sk_test_\S+$/.test(process.env.GNAKRYPAY_TEST_API_KEY||'') && Boolean(process.env.GNAKRYPAY_WEBHOOK_SECRET) && process.env.GNAKRYPAY_CONTRACT_VERIFIED==='1'
}
export async function creerCheckoutGnakry(p:{montant:number;reference:string;description:string;returnUrl:string}){
  if(!gnakryConfigure())throw Error('GnakryPay : configuration de test ou contrat API non validé.')
  const base=(process.env.GNAKRYPAY_BASE_URL||'https://api.gnakrypay.com/v1').replace(/\/+$/,'')
  if(base!=='https://api.gnakrypay.com/v1')throw Error('URL GnakryPay non autorisée.')
  const retour=new URL(p.returnUrl)
  if(retour.origin!=='https://sila.afrikadema.com')throw Error('Domaine de retour GnakryPay non autorisé.')
  if(!montantEntier(p.montant))throw Error('Montant GNF invalide.')
  // Provisional request schema: do not enable until official checkout example confirms these fields.
  const r=await fetch(base+'/payments/checkout',{method:'POST',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000),headers:{
    Authorization:'Bearer '+process.env.GNAKRYPAY_TEST_API_KEY,Accept:'application/json','Content-Type':'application/json','Idempotency-Key':p.reference
  },body:JSON.stringify({amount:p.montant,currency:'GNF',reference:p.reference,description:p.description,return_url:retour.toString()})})
  if(!r.ok)throw Error('GnakryPay checkout HTTP '+r.status)
  const operation=lireCheckout(await r.json())
  if(!operation)throw Error('Réponse checkout GnakryPay non reconnue.')
  return operation
}
