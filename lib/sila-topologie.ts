export type SensRoute = 'aller' | 'retour'
export type SegmentOriente = { id:string; de:string; vers:string; axe:string }
// These are declared intersections, not geographic-nearness heuristics.
export function segmentsOrientes(axes: {code:string;points:string[]}[]): SegmentOriente[] {
  return axes.flatMap(a=>a.points.slice(1).flatMap((b,i)=>{
    const de=a.points[i]
    return [{id:a.code+':'+i+':aller',de,vers:b,axe:a.code},{id:a.code+':'+i+':retour',de:b,vers:de,axe:a.code}]
  }))
}
/** Indicative upstream spillback: only declared upstream turns, no U-turn and no reinforcement loop.
 * Inputs are severity 0..1. Observed inputs are never overwritten downwards.
 * The model does not infer physical one-way rules; OSRM provides those for real navigation.
 */
export function propagerCongestion(segments:SegmentOriente[], observations:Record<string,number>, pas=2, attenuation=0.45) {
  let niveau:Record<string,number> = {}
  const val=(v:number|undefined)=>Number.isFinite(v)?Math.min(1,Math.max(0,v!)):0
  for (const s of segments) niveau[s.id]=val(observations[s.id])
  const facteur=Math.max(0,Math.min(0.9,attenuation))
  for(let i=0;i<Math.min(6,Math.max(0,pas));i++){
    const next={...niveau}
    for(const s of segments){
      const aval=segments.filter(t=>t.de===s.vers && t.vers!==s.de)
      const risque=aval.reduce((m,t)=>Math.max(m,niveau[t.id]??0),0)*facteur
      next[s.id]=Math.max(val(observations[s.id]),risque)
    }
    niveau=next
  }
  return niveau
}
