// Catalogue initial (socle). Il est copié en base par db/migrations/004_catalogue_seed.sql
// (régénérer avec `pnpm db:seed-catalogue`). Ensuite, l'admin SILA l'enrichit depuis /admin/catalogue.

export const CATEGORIES_VEHICULE = [
  'Berline',
  'Citadine',
  'SUV',
  '4x4',
  'Pick-up',
  'Minibus',
  'Bus',
  'Camionnette',
  'Fourgon',
  'Camion léger',
  'Camion moyen',
  'Poids lourd',
  'Tracteur routier',
  'Remorque',
  'Porte-conteneurs',
  'Véhicule frigorifique',
  'Véhicule spécialisé',
] as const

export const MARQUES_PRIORITAIRES = ['Toyota', 'Nissan']

const CATALOGUE_BRUT: Record<string, string> = {
  Toyota:
    'Corolla|Corolla Cross|Camry|Yaris|Yaris Cross|RAV4|Land Cruiser|Land Cruiser Prado|Hilux|Fortuner|Highlander|Avensis|Auris|Aygo|Hiace|Coaster|Vitz|Rush|Raize|C-HR|Urban Cruiser|Matrix|Verso|Sienna|Tacoma|Tundra|4Runner|Sequoia|Alphard|Vellfire|Probox|Succeed|Crown|Prius|Dyna',
  Nissan:
    'Patrol Y61|Patrol Y62|Patrol|Navara|Qashqai|X-Trail|Juke|Pathfinder|Murano|Sunny|Sentra|Altima|Tiida|Micra|Note|Kicks|Rogue|Frontier|Armada|Urvan|Civilian|NP300|Almera|Maxima|Terrano|Hardbody|NV200|Leaf',
  'Mercedes-Benz':
    'Classe A|Classe B|Classe C|Classe E|Classe S|GLA|GLB|GLC|GLE|GLS|Classe G|Sprinter|Vito|Citan|Actros|Atego|Axor|Arocs|Unimog',
  BMW: 'Série 1|Série 2|Série 3|Série 4|Série 5|Série 7|Série 8|X1|X2|X3|X4|X5|X6|X7|XM|i3|i4|iX',
  Volkswagen: 'Golf|Polo|Passat|Jetta|Tiguan|Touareg|T-Roc|T-Cross|Amarok|Transporter|Caddy|Crafter',
  Hyundai: 'Tucson|Santa Fe|Creta|Kona|Elantra|Accent|Sonata|i10|i20|i30|Staria|H1|Porter',
  Kia: 'Sportage|Sorento|Seltos|Rio|Picanto|Cerato|K5|Carnival|Sonet|Telluride',
  Peugeot: '206|207|208|301|307|308|407|408|508|2008|3008|5008|Partner|Expert|Boxer|Landtrek',
  Renault: 'Clio|Megane|Logan|Sandero|Duster|Captur|Koleos|Kangoo|Trafic|Master|Kwid',
  Ford: 'Fiesta|Focus|Fusion|Mondeo|EcoSport|Kuga|Escape|Edge|Explorer|Everest|Expedition|Ranger|F-150|Transit|Transit Custom',
  Honda: 'Civic|Accord|City|Fit|Jazz|HR-V|CR-V|Pilot|Odyssey',
  Mitsubishi: 'Mirage|Lancer|ASX|Eclipse Cross|Outlander|Pajero|Pajero Sport|L200|Montero|Canter|Fighter',
  Suzuki: 'Alto|Celerio|Swift|Dzire|Baleno|Ertiga|Vitara|Grand Vitara|Jimny|S-Presso|Carry',
  Mazda: 'Mazda2|Mazda3|Mazda6|CX-3|CX-30|CX-5|CX-9|BT-50',
  Chevrolet: 'Spark|Aveo|Cruze|Malibu|Captiva|Equinox|Trailblazer|Tahoe|Suburban|Silverado|Colorado',
  Lexus: 'IS|ES|LS|UX|NX|RX|GX|LX',
  Audi: 'A1|A3|A4|A5|A6|A7|A8|Q2|Q3|Q5|Q7|Q8|e-tron|TT',
  Porsche: '911|Cayenne|Macan|Panamera|Taycan',
  'Land Rover': 'Defender|Discovery|Discovery Sport|Freelander',
  'Range Rover': 'Range Rover|Range Rover Sport|Range Rover Velar|Range Rover Evoque',
  Jeep: 'Renegade|Compass|Cherokee|Grand Cherokee|Wrangler|Gladiator',
  Isuzu: 'D-Max|MU-X|NPR|NQR|FRR|FVR|Giga',
  Subaru: 'Impreza|Legacy|Forester|Outback|XV',
  Volvo: 'S60|S90|XC40|XC60|XC90|FL|FE|FM|FMX|FH',
  Tesla: 'Model 3|Model S|Model X|Model Y',
  BYD: 'Atto 3|Dolphin|Seal|Han|Tang|Song Plus|F3|Qin',
  Chery: 'Tiggo 2|Tiggo 4|Tiggo 7|Tiggo 8|Arrizo 5|QQ',
  Geely: 'Coolray|Azkarra|Okavango|Emgrand|Monjaro',
  'Great Wall Motors': 'Wingle 5|Wingle 7|Poer|Steed',
  Dacia: 'Logan|Sandero|Duster|Lodgy|Dokker|Spring',
  Fiat: 'Panda|500|Tipo|Punto|Doblo|Ducato|Fiorino|Strada',
  Opel: 'Corsa|Astra|Insignia|Mokka|Crossland|Grandland|Zafira|Vivaro|Combo',
  Skoda: 'Fabia|Octavia|Superb|Kamiq|Karoq|Kodiaq',
  MG: 'MG3|MG5|MG6|ZS|HS|RX5|GT',
  JAC: 'S2|S3|S4|J7|T6|T8|Sunray|N-Series',
  FAW: 'Besturn B50|Bestune T77|J5|J6|Tiger V',
  Dongfeng: 'Rich 6|AX7|Captain|KR|KL|KX',
  Foton: 'Tunland|View|Aumark|Auman|Ollin',
  BAIC: 'X35|X55|BJ40|BJ60|D20',
  Changan: 'Alsvin|CS35|CS55|CS75|CS85|Hunter',
  Jetour: 'X70|X90|Dashing|T2',
  Haval: 'Jolion|H2|H6|H9|Dargo',
  Maxus: 'T60|T90|D60|G10|V80|Deliver 9',
  GAC: 'GS3|GS4|GS8|GN8|Empow',
  Wuling: 'Hongguang|Almaz|Cortez|Air EV',
  Tata: 'Indica|Nexon|Xenon|LPT 613|LPT 1518|Prima|Ultra',
  'Ashok Leyland': 'Dost|Boss|Ecomet|Falcon|Lynx',
  Mack: 'Granite|Anthem|Pinnacle|Titan',
  KamAZ: '43118|5490|6520|65115',
  Shacman: 'F2000|F3000|X3000|H3000',
  Sinotruk: 'Howo A7|Howo T5G|Sitrak C7H|Hohan',
  Howo: 'A7|T5G|TX|371',
  JMC: 'Vigus|Carrying|Conquer|N-Series',
  MAN: 'TGL|TGM|TGS|TGX',
  Scania: 'Série P|Série G|Série R|Série S',
  Iveco: 'Daily|Eurocargo|Stralis|S-Way|Trakker',
  Hino: '300|500|700',
  Fuso: 'Canter|Fighter|Super Great|Rosa',
  DAF: 'LF|CF|XF|XG',
  Daihatsu: 'Terios|Sirion|Hijet|Gran Max',
  Proton: 'Saga|Persona|X50|X70',
  Infiniti: 'Q50|QX50|QX60|QX80',
  Cadillac: 'Escalade|XT4|XT5|XT6',
  GMC: 'Sierra|Yukon|Acadia|Terrain',
  Dodge: 'Charger|Durango|Journey',
  Ram: '1500|2500|3500|ProMaster',
  Citroën: 'C3|C4|C5 Aircross|Berlingo|Jumpy|Jumper',
  Seat: 'Ibiza|Leon|Arona|Ateca',
  'Alfa Romeo': 'Giulietta|Giulia|Stelvio',
  Jaguar: 'XE|XF|F-Pace|E-Pace',
  Mini: 'Cooper|Countryman|Clubman',
  SsangYong: 'Tivoli|Korando|Rexton|Musso',
  Lada: 'Niva|Granta|Vesta',
  'Autre marque': 'Autre modèle',
}

export type MarqueCatalogue = { nom: string; prioritaire: boolean; modeles: string[] }

export const CATALOGUE_INITIAL: MarqueCatalogue[] = Object.entries(CATALOGUE_BRUT).map(([nom, liste]) => ({
  nom,
  prioritaire: MARQUES_PRIORITAIRES.includes(nom),
  modeles: [...new Set(liste.split('|'))],
}))

/** Toyota, Nissan, puis ordre alphabétique ; "Autre marque" toujours en dernier. */
export function trierMarques<T extends { nom: string; prioritaire?: boolean }>(marques: T[]): T[] {
  const rang = (m: T) => {
    const i = MARQUES_PRIORITAIRES.indexOf(m.nom)
    if (i >= 0) return i
    if (m.prioritaire) return MARQUES_PRIORITAIRES.length
    if (m.nom === 'Autre marque') return 10_000
    return 1_000
  }
  return [...marques].sort((a, b) => rang(a) - rang(b) || a.nom.localeCompare(b.nom, 'fr'))
}

export function normaliser(s: string) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}
