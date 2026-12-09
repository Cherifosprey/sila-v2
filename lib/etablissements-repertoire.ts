// Répertoire client SILA, 8 décembre 2026. Transcription des 132 lignes GPS.
// Les coordonnées et contacts ne constituent pas une vérification terrain.
// Les alias sont conservés dans la source mais regroupés dans l'annuaire.
import type { Etablissement } from './etablissements-types'
const lignes = [
  {
    "id": "pdf-001",
    "nom": "Atlantic View Hotel",
    "categorie": "Hôtels",
    "lat": 9.61054,
    "lng": -13.64975,
    "telephone": "+224660777771",
    "quartier": "Kipé",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-002",
    "nom": "Club de Kipé",
    "categorie": "Hôtels",
    "lat": 9.5991875,
    "lng": -13.6505625,
    "telephone": "+224669000999",
    "quartier": "Kipé Dadya",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-003",
    "nom": "DjamiYah Appart' Hôtel",
    "categorie": "Hôtels",
    "lat": 9.586221,
    "lng": -13.659447,
    "telephone": "+224654242400",
    "quartier": null,
    "commune": "Ratoma"
  },
  {
    "id": "pdf-004",
    "nom": "Grand Hotel Central GHC",
    "categorie": "Hôtels",
    "lat": 9.50849,
    "lng": -13.71073,
    "telephone": "+224623956955",
    "quartier": "Kaloum centre",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-005",
    "nom": "Hôtel Belle Vue",
    "categorie": "Hôtels",
    "lat": 9.5343,
    "lng": -13.6799,
    "telephone": "+224611929278",
    "quartier": "Belle-vue",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-006",
    "nom": "Hôtel Coléah",
    "categorie": "Hôtels",
    "lat": 9.52835,
    "lng": -13.68256,
    "telephone": "+224628681060",
    "quartier": "Lanséboudji",
    "commune": "Matam"
  },
  {
    "id": "pdf-007",
    "nom": "Hôtel Golden Plazza",
    "categorie": "Hôtels",
    "lat": 9.50968,
    "lng": -13.71063,
    "telephone": "+224612888848",
    "quartier": "Almamya",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-008",
    "nom": "Hôtel Mariador Palace",
    "categorie": "Hôtels",
    "lat": 9.58941,
    "lng": -13.65871,
    "telephone": "+224620474966",
    "quartier": "Taouyah",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-009",
    "nom": "Hôtel Mariador Park",
    "categorie": "Hôtels",
    "lat": 9.58335,
    "lng": -13.66086,
    "telephone": "+224655132020",
    "quartier": "Taouyah",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-010",
    "nom": "Hôtel Petit Bateau",
    "categorie": "Hôtels",
    "lat": 9.52313,
    "lng": -13.70491,
    "telephone": "+224657798000",
    "quartier": "Coronthie",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-011",
    "nom": "Hôtel Riviera Taouyah",
    "categorie": "Hôtels",
    "lat": 9.53703,
    "lng": -13.67847,
    "telephone": "+224629005375",
    "quartier": "Taouyah",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-012",
    "nom": "Hôtel Solima",
    "categorie": "Hôtels",
    "lat": 9.55031,
    "lng": -13.67564,
    "telephone": "+224623259667",
    "quartier": "Dixinn Port I",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-013",
    "nom": "Hôtel de Golfe",
    "categorie": "Hôtels",
    "lat": 9.56893,
    "lng": -13.66114,
    "telephone": "+224664259478",
    "quartier": "Minière Cité",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-014",
    "nom": "Hôtel du Nord",
    "categorie": "Hôtels",
    "lat": 9.59331,
    "lng": -13.65721,
    "telephone": "+224622206089",
    "quartier": "Ratoma",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-015",
    "nom": "L'Hôtel du Nord",
    "categorie": "Hôtels",
    "lat": 9.59331,
    "lng": -13.65721,
    "telephone": "+224622206089",
    "quartier": "Ratoma",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-016",
    "nom": "Millenium Suites",
    "categorie": "Hôtels",
    "lat": 9.54647,
    "lng": -13.6792,
    "telephone": "+224623623623",
    "quartier": "Landréah",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-017",
    "nom": "Noom Hotel Conakry",
    "categorie": "Hôtels",
    "lat": 9.5072,
    "lng": -13.70364,
    "telephone": "+224626333333",
    "quartier": "Téminétaye",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-018",
    "nom": "ONOMO Hotel Conakry",
    "categorie": "Hôtels",
    "lat": 9.52138,
    "lng": -13.68803,
    "telephone": "+224624931616",
    "quartier": "Tombo",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-019",
    "nom": "Palm Camayenne",
    "categorie": "Hôtels",
    "lat": 9.53555,
    "lng": -13.68894,
    "telephone": "+224657101010",
    "quartier": "Camayenne",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-020",
    "nom": "Primus Hôtel Kaloum",
    "categorie": "Hôtels",
    "lat": 9.511694,
    "lng": -13.711296,
    "telephone": "+224626999999",
    "quartier": "Kaloum centre",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-021",
    "nom": "Riviera Royal Hotel",
    "categorie": "Hôtels",
    "lat": 9.52115,
    "lng": -13.69513,
    "telephone": "+224664223303",
    "quartier": "Tombo",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-022",
    "nom": "Résidence Nongo",
    "categorie": "Hôtels",
    "lat": 9.50917,
    "lng": -13.7122,
    "telephone": "+224625210066",
    "quartier": "Nongo",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-023",
    "nom": "Souaré Premium Hôtel",
    "categorie": "Hôtels",
    "lat": 9.50723,
    "lng": -13.70971,
    "telephone": "+224628918201",
    "quartier": "Manquepas",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-024",
    "nom": "Village Hôtel Tassana",
    "categorie": "Hôtels",
    "lat": 9.6491776,
    "lng": -13.5364832,
    "telephone": "+224657208787",
    "quartier": "Dabompa",
    "commune": "Matoto"
  },
  {
    "id": "pdf-025",
    "nom": "Résidence Alima",
    "categorie": "Hôtels",
    "lat": 9.54701,
    "lng": -13.67844,
    "telephone": "+224624160282",
    "quartier": "Landréah",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-026",
    "nom": "Pharmacie Afia",
    "categorie": "Pharmacies",
    "lat": 9.60389,
    "lng": -13.6422,
    "telephone": "+224622224797",
    "quartier": "Kaporo",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-027",
    "nom": "Pharmacie Aissatou",
    "categorie": "Pharmacies",
    "lat": 9.53564,
    "lng": -13.67802,
    "telephone": "+224622308652",
    "quartier": "Coléah",
    "commune": "Matam"
  },
  {
    "id": "pdf-028",
    "nom": "Pharmacie Aissatou Dalanda",
    "categorie": "Pharmacies",
    "lat": 9.62291,
    "lng": -13.59816,
    "telephone": "+224611631930",
    "quartier": "Simambossia",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-029",
    "nom": "Pharmacie Alhamdou",
    "categorie": "Pharmacies",
    "lat": 9.61722,
    "lng": -13.59579,
    "telephone": "+224628701398",
    "quartier": "Matoto Centre",
    "commune": "Matoto"
  },
  {
    "id": "pdf-030",
    "nom": "Pharmacie Alima",
    "categorie": "Pharmacies",
    "lat": 9.60763,
    "lng": -13.59788,
    "telephone": "+224620277351",
    "quartier": "Kondéboungni",
    "commune": "Matoto"
  },
  {
    "id": "pdf-031",
    "nom": "Pharmacie Amadou",
    "categorie": "Pharmacies",
    "lat": 9.6160625,
    "lng": -13.6329375,
    "telephone": "+224625285051",
    "quartier": "Nongo",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-032",
    "nom": "Pharmacie Ben Oumar",
    "categorie": "Pharmacies",
    "lat": 9.54433,
    "lng": -13.66113,
    "telephone": "+224622239169",
    "quartier": "Madina Boussoura",
    "commune": "Matam"
  },
  {
    "id": "pdf-033",
    "nom": "Pharmacie Bouliwel",
    "categorie": "Pharmacies",
    "lat": 9.58618,
    "lng": -13.62983,
    "telephone": "+224622248931",
    "quartier": "Bambeto",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-034",
    "nom": "Pharmacie Camayenne Plage",
    "categorie": "Pharmacies",
    "lat": 9.53467,
    "lng": -13.68929,
    "telephone": "+224628863941",
    "quartier": "Camayenne",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-035",
    "nom": "Pharmacie Centrale de Guinée",
    "categorie": "Pharmacies",
    "lat": 9.5459,
    "lng": -13.67093,
    "telephone": "+224624069871",
    "quartier": "Dixinn Mosquée",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-036",
    "nom": "Pharmacie Coléah Lanséboudji",
    "categorie": "Pharmacies",
    "lat": 9.52588,
    "lng": -13.6854,
    "telephone": "+224624979725",
    "quartier": "Lanséboudji",
    "commune": "Matam"
  },
  {
    "id": "pdf-037",
    "nom": "Pharmacie Conseil",
    "categorie": "Pharmacies",
    "lat": 9.51403,
    "lng": -13.70156,
    "telephone": "+224622242710",
    "quartier": "Sans-fil",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-038",
    "nom": "Pharmacie Dar-es-Salam Badougoula",
    "categorie": "Pharmacies",
    "lat": 9.55754,
    "lng": -13.64864,
    "telephone": "+224628452497",
    "quartier": "Carrière",
    "commune": "Matam"
  },
  {
    "id": "pdf-039",
    "nom": "Pharmacie Djifing",
    "categorie": "Pharmacies",
    "lat": 9.6431875,
    "lng": -13.5640625,
    "telephone": "+224621984339",
    "quartier": "Entag",
    "commune": "Matoto"
  },
  {
    "id": "pdf-040",
    "nom": "Pharmacie Dougoun",
    "categorie": "Pharmacies",
    "lat": 9.57703,
    "lng": -13.65658,
    "telephone": "+224657991432",
    "quartier": "Taouyah Petit Lac",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-041",
    "nom": "Pharmacie Eyenga",
    "categorie": "Pharmacies",
    "lat": 9.54608,
    "lng": -13.67839,
    "telephone": "+224628214944",
    "quartier": "Landréah",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-042",
    "nom": "Pharmacie FELLAH Nongo",
    "categorie": "Pharmacies",
    "lat": 9.62312,
    "lng": -13.63787,
    "telephone": "+224666519224",
    "quartier": "Nongo",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-043",
    "nom": "Pharmacie Fooly",
    "categorie": "Pharmacies",
    "lat": 9.61651,
    "lng": -13.64034,
    "telephone": "+224623220317",
    "quartier": "Nongo",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-044",
    "nom": "Pharmacie Gbessia Niger",
    "categorie": "Pharmacies",
    "lat": 9.56812,
    "lng": -13.63126,
    "telephone": "+224621392634",
    "quartier": "Gbessia Centre",
    "commune": "Gbessia"
  },
  {
    "id": "pdf-045",
    "nom": "Pharmacie Grande Mosquée Faycal",
    "categorie": "Pharmacies",
    "lat": 9.533,
    "lng": -13.682,
    "telephone": "+224611569315",
    "quartier": "Coléah",
    "commune": "Matam"
  },
  {
    "id": "pdf-046",
    "nom": "Pharmacie Hawa",
    "categorie": "Pharmacies",
    "lat": 9.53155,
    "lng": -13.68068,
    "telephone": "+224622396854",
    "quartier": "Lanséboudji",
    "commune": "Matam"
  },
  {
    "id": "pdf-047",
    "nom": "Pharmacie Kandara",
    "categorie": "Pharmacies",
    "lat": 9.57713,
    "lng": -13.65347,
    "telephone": "+224622250945",
    "quartier": "Hamdallaye II",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-048",
    "nom": "Pharmacie Kaporo",
    "categorie": "Pharmacies",
    "lat": 9.61262,
    "lng": -13.64415,
    "telephone": "+224621755725",
    "quartier": "Kaporo Centre",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-049",
    "nom": "Pharmacie Kaporo Rails",
    "categorie": "Pharmacies",
    "lat": 9.60281,
    "lng": -13.64114,
    "telephone": "+224621090233",
    "quartier": "Kaporo Rails",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-050",
    "nom": "Pharmacie Kelety",
    "categorie": "Pharmacies",
    "lat": 9.5963125,
    "lng": -13.6034375,
    "telephone": "+224621699373",
    "quartier": "Yimbaya Tannerie",
    "commune": "Matoto"
  },
  {
    "id": "pdf-051",
    "nom": "Pharmacie Kesso",
    "categorie": "Pharmacies",
    "lat": 9.62225,
    "lng": -13.5992,
    "telephone": "+224621772700",
    "quartier": "Simambossia",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-052",
    "nom": "Pharmacie Kipé",
    "categorie": "Pharmacies",
    "lat": 9.60121,
    "lng": -13.65241,
    "telephone": "+224628484962",
    "quartier": "Kipé",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-053",
    "nom": "Pharmacie La Gloire",
    "categorie": "Pharmacies",
    "lat": 9.618,
    "lng": -13.62,
    "telephone": "+224621989781",
    "quartier": "Bantounka II",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-054",
    "nom": "Pharmacie La Piété",
    "categorie": "Pharmacies",
    "lat": 9.5632,
    "lng": -13.63797,
    "telephone": "+224664234842",
    "quartier": "Bonfi",
    "commune": "Matam"
  },
  {
    "id": "pdf-055",
    "nom": "Pharmacie Le Diamant",
    "categorie": "Pharmacies",
    "lat": 9.52929,
    "lng": -13.68781,
    "telephone": "+224623452787",
    "quartier": "Cameroun",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-056",
    "nom": "Pharmacie Le Grand",
    "categorie": "Pharmacies",
    "lat": 9.635,
    "lng": -13.613,
    "telephone": "+224628237171",
    "quartier": "Lambanyi",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-057",
    "nom": "Pharmacie Le Miel",
    "categorie": "Pharmacies",
    "lat": 9.63184,
    "lng": -13.59737,
    "telephone": "+224626482832",
    "quartier": "Lambanyi",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-058",
    "nom": "Pharmacie Le Vénus",
    "categorie": "Pharmacies",
    "lat": 9.57927,
    "lng": -13.65686,
    "telephone": "+224664331883",
    "quartier": "Taouyah",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-059",
    "nom": "Pharmacie Liberté",
    "categorie": "Pharmacies",
    "lat": 9.50977,
    "lng": -13.71326,
    "telephone": "+224622262027",
    "quartier": "Taouyah",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-060",
    "nom": "Pharmacie Limania Gbessia",
    "categorie": "Pharmacies",
    "lat": 9.56566,
    "lng": -13.62222,
    "telephone": "+224628844193",
    "quartier": "Gbessia Port 2",
    "commune": "Gbessia"
  },
  {
    "id": "pdf-061",
    "nom": "Pharmacie Lomou",
    "categorie": "Pharmacies",
    "lat": 9.56935,
    "lng": -13.64503,
    "telephone": "+224628282067",
    "quartier": "Dar-Es-Salam",
    "commune": "Gbessia"
  },
  {
    "id": "pdf-062",
    "nom": "Pharmacie Ma Mère",
    "categorie": "Pharmacies",
    "lat": 9.67726,
    "lng": -13.54317,
    "telephone": "+224628120306",
    "quartier": "T8",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-063",
    "nom": "Pharmacie Madeleine",
    "categorie": "Pharmacies",
    "lat": 9.53512,
    "lng": -13.67793,
    "telephone": "+224628694360",
    "quartier": "Coléah Cité",
    "commune": "Matam"
  },
  {
    "id": "pdf-064",
    "nom": "Pharmacie Mafanco",
    "categorie": "Pharmacies",
    "lat": 9.53924,
    "lng": -13.67102,
    "telephone": "+224622515943",
    "quartier": "Mafanco",
    "commune": "Matam"
  },
  {
    "id": "pdf-065",
    "nom": "Pharmacie Maferin",
    "categorie": "Pharmacies",
    "lat": 9.59533,
    "lng": -13.6089,
    "telephone": "+224613938077",
    "quartier": "Yimbaya",
    "commune": "Matoto"
  },
  {
    "id": "pdf-066",
    "nom": "Pharmacie Mama Dalanda",
    "categorie": "Pharmacies",
    "lat": 9.61691,
    "lng": -13.61802,
    "telephone": "+224622248092",
    "quartier": "Petit Simbaya",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-067",
    "nom": "Pharmacie Manize Kolie",
    "categorie": "Pharmacies",
    "lat": 9.54948,
    "lng": -13.67523,
    "telephone": "+224660060689",
    "quartier": "Dixinn école",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-068",
    "nom": "Pharmacie Manquepas",
    "categorie": "Pharmacies",
    "lat": 9.50877,
    "lng": -13.71144,
    "telephone": "+224629654070",
    "quartier": "Manquepas",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-069",
    "nom": "Pharmacie Mariadou",
    "categorie": "Pharmacies",
    "lat": 9.55816,
    "lng": -13.66441,
    "telephone": null,
    "quartier": "Belle Vue",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-070",
    "nom": "Pharmacie Mariham",
    "categorie": "Pharmacies",
    "lat": 9.619,
    "lng": -13.632,
    "telephone": "+224628290264",
    "quartier": "Nongo",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-071",
    "nom": "Pharmacie Matam",
    "categorie": "Pharmacies",
    "lat": 9.55231,
    "lng": -13.65103,
    "telephone": "+224622424292",
    "quartier": "Matam",
    "commune": "Matam"
  },
  {
    "id": "pdf-072",
    "nom": "Pharmacie Mitady",
    "categorie": "Pharmacies",
    "lat": 9.64314,
    "lng": -13.58627,
    "telephone": "+224622408078",
    "quartier": "Wanindara",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-073",
    "nom": "Pharmacie Mme Cherif",
    "categorie": "Pharmacies",
    "lat": 9.56375,
    "lng": -13.66233,
    "telephone": "+224621546243",
    "quartier": "Minière",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-074",
    "nom": "Pharmacie Mody Oury",
    "categorie": "Pharmacies",
    "lat": 9.60206,
    "lng": -13.64015,
    "telephone": "+224627916935",
    "quartier": "Kaporo Rails",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-075",
    "nom": "Pharmacie Mossoni",
    "categorie": "Pharmacies",
    "lat": 9.6113,
    "lng": -13.59492,
    "telephone": "+224628861925",
    "quartier": "Matoto Marché",
    "commune": "Matoto"
  },
  {
    "id": "pdf-076",
    "nom": "Pharmacie Mouctar",
    "categorie": "Pharmacies",
    "lat": 9.59166,
    "lng": -13.62553,
    "telephone": "+224628031159",
    "quartier": "Koloma I",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-077",
    "nom": "Pharmacie Moussoukoro",
    "categorie": "Pharmacies",
    "lat": 9.59,
    "lng": -13.656,
    "telephone": "+224612946818",
    "quartier": "Ratoma Centre",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-078",
    "nom": "Pharmacie Moustapha",
    "categorie": "Pharmacies",
    "lat": 9.60585,
    "lng": -13.64778,
    "telephone": "+224623646808",
    "quartier": "Kipé",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-079",
    "nom": "Pharmacie Nafaya",
    "categorie": "Pharmacies",
    "lat": 9.50723,
    "lng": -13.71019,
    "telephone": "+224664216940",
    "quartier": "Manquepas",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-080",
    "nom": "Pharmacie Nakany",
    "categorie": "Pharmacies",
    "lat": 9.62899,
    "lng": -13.58364,
    "telephone": "+224622901734",
    "quartier": "Sangoyah Mosquée",
    "commune": "Matoto"
  },
  {
    "id": "pdf-081",
    "nom": "Pharmacie Nicolas",
    "categorie": "Pharmacies",
    "lat": 9.62509,
    "lng": -13.63453,
    "telephone": "+224620002003",
    "quartier": "Cosa / Nongo",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-082",
    "nom": "Pharmacie Nongo Centre",
    "categorie": "Pharmacies",
    "lat": 9.61709,
    "lng": -13.63413,
    "telephone": "+224622580728",
    "quartier": "Nongo",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-083",
    "nom": "Pharmacie Nongo Taady",
    "categorie": "Pharmacies",
    "lat": 9.62308,
    "lng": -13.63198,
    "telephone": "+224621157350",
    "quartier": "Nongo Taady",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-084",
    "nom": "Pharmacie Nouni",
    "categorie": "Pharmacies",
    "lat": 9.5985,
    "lng": -13.65337,
    "telephone": "+224622445022",
    "quartier": "Kipé",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-085",
    "nom": "Pharmacie Nouvelle Coronthie",
    "categorie": "Pharmacies",
    "lat": 9.51418,
    "lng": -13.70196,
    "telephone": "+224628460437",
    "quartier": "Coronthie",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-086",
    "nom": "Pharmacie Orialen",
    "categorie": "Pharmacies",
    "lat": 9.57619,
    "lng": -13.62384,
    "telephone": "+224622243878",
    "quartier": "Cité de l'Air",
    "commune": "Matoto"
  },
  {
    "id": "pdf-087",
    "nom": "Pharmacie Printania",
    "categorie": "Pharmacies",
    "lat": 9.50838,
    "lng": -13.70905,
    "telephone": "+224610026802",
    "quartier": "Almamya",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-088",
    "nom": "Pharmacie Référence",
    "categorie": "Pharmacies",
    "lat": 9.588,
    "lng": -13.632,
    "telephone": "+224666290714",
    "quartier": "Bambeto",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-089",
    "nom": "Pharmacie San Fil",
    "categorie": "Pharmacies",
    "lat": 9.5153625,
    "lng": -13.6995156,
    "telephone": "+224628413217",
    "quartier": "Sans-fil",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-090",
    "nom": "Pharmacie Sankoumba Diaby",
    "categorie": "Pharmacies",
    "lat": 9.62976,
    "lng": -13.57555,
    "telephone": "+224622531214",
    "quartier": "Sankoumbaya",
    "commune": "Matoto"
  },
  {
    "id": "pdf-091",
    "nom": "Pharmacie Soba",
    "categorie": "Pharmacies",
    "lat": 9.64185,
    "lng": -13.60582,
    "telephone": "+224622628035",
    "quartier": "Lambanyi",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-092",
    "nom": "Pharmacie Stade Nongo",
    "categorie": "Pharmacies",
    "lat": 9.62167,
    "lng": -13.63186,
    "telephone": null,
    "quartier": "Nongo",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-093",
    "nom": "Pharmacie Sékou",
    "categorie": "Pharmacies",
    "lat": 9.6721,
    "lng": -13.55288,
    "telephone": "+224622408599",
    "quartier": "Sonfonia",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-094",
    "nom": "Pharmacie Taqwaa",
    "categorie": "Pharmacies",
    "lat": 9.61244,
    "lng": -13.59253,
    "telephone": "+224622069932",
    "quartier": "Matoto Marché",
    "commune": "Matoto"
  },
  {
    "id": "pdf-095",
    "nom": "Pharmacie Tima",
    "categorie": "Pharmacies",
    "lat": 9.56845,
    "lng": -13.63515,
    "telephone": "+224625624764",
    "quartier": "Gbessia Cité 1",
    "commune": "Gbessia"
  },
  {
    "id": "pdf-096",
    "nom": "Pharmacie Tokounou",
    "categorie": "Pharmacies",
    "lat": 9.55214,
    "lng": -13.67141,
    "telephone": "+224627475804",
    "quartier": "Dixinn",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-097",
    "nom": "Pharmacie Tombo",
    "categorie": "Pharmacies",
    "lat": 9.51733,
    "lng": -13.69629,
    "telephone": "+224664263994",
    "quartier": "Tombo",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-098",
    "nom": "Pharmacie Toupou",
    "categorie": "Pharmacies",
    "lat": 9.56336,
    "lng": -13.6394,
    "telephone": "+224628769219",
    "quartier": "Dabondy II",
    "commune": "Matoto"
  },
  {
    "id": "pdf-099",
    "nom": "Pharmacie Youssouf",
    "categorie": "Pharmacies",
    "lat": 9.65815,
    "lng": -13.59895,
    "telephone": "+224620578061",
    "quartier": "Kobaya",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-100",
    "nom": "Pharmacie Zouhera",
    "categorie": "Pharmacies",
    "lat": 9.63868,
    "lng": -13.61659,
    "telephone": "+224655602114",
    "quartier": "Lambanyi",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-101",
    "nom": "Pharmacie du Commerce",
    "categorie": "Pharmacies",
    "lat": 9.51228,
    "lng": -13.71424,
    "telephone": "+224620821242",
    "quartier": "Almamya",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-102",
    "nom": "Pharmacie du Peuple",
    "categorie": "Pharmacies",
    "lat": 9.55687,
    "lng": -13.66871,
    "telephone": "+224625410531",
    "quartier": "Bellevue",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-103",
    "nom": "Pharmacie du Soleil",
    "categorie": "Pharmacies",
    "lat": 9.57914,
    "lng": -13.62423,
    "telephone": "+224629363634",
    "quartier": "Cité de l'air",
    "commune": "Gbessia"
  },
  {
    "id": "pdf-104",
    "nom": "Aquarium Restaurant Lounge & Bar",
    "categorie": "Restaurants",
    "lat": 9.51755,
    "lng": -13.69429,
    "telephone": "+224623300500",
    "quartier": "Tombo",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-105",
    "nom": "Cherry Resto Café",
    "categorie": "Restaurants",
    "lat": 9.52839,
    "lng": -13.68984,
    "telephone": "+224666333363",
    "quartier": "Cameroun",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-106",
    "nom": "Cèdre",
    "categorie": "Restaurants",
    "lat": 9.51003,
    "lng": -13.71074,
    "telephone": "+224664531415",
    "quartier": "Almamya",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-107",
    "nom": "Grand Hotel Central — restaurant",
    "categorie": "Restaurants",
    "lat": 9.50856,
    "lng": -13.71061,
    "telephone": "+224623800800",
    "quartier": "Manquepas",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-108",
    "nom": "La Perla",
    "categorie": "Restaurants",
    "lat": 9.51071,
    "lng": -13.71314,
    "telephone": "+224666000071",
    "quartier": null,
    "commune": "Kaloum"
  },
  {
    "id": "pdf-109",
    "nom": "Le Sinah Restaurant",
    "categorie": "Restaurants",
    "lat": 9.5084875,
    "lng": -13.7115156,
    "telephone": "+224612211211",
    "quartier": "Manquepas",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-110",
    "nom": "Les Jardins de Guinée",
    "categorie": "Restaurants",
    "lat": 9.52925,
    "lng": -13.68283,
    "telephone": "+224628680808",
    "quartier": "Lanséboudji",
    "commune": "Matam"
  },
  {
    "id": "pdf-111",
    "nom": "ONOMO Hotel Conakry",
    "categorie": "Restaurants",
    "lat": 9.52138,
    "lng": -13.68803,
    "telephone": "+224624931616",
    "quartier": "Tombo",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-112",
    "nom": "Primus Hotel Kaloum — restaurants",
    "categorie": "Restaurants",
    "lat": 9.511694,
    "lng": -13.711296,
    "telephone": "+224626999999",
    "quartier": "Almamya",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-113",
    "nom": "Restaurant Arabyana",
    "categorie": "Restaurants",
    "lat": 9.54568,
    "lng": -13.66827,
    "telephone": "+224669300300",
    "quartier": "Sig Madina",
    "commune": "Matam"
  },
  {
    "id": "pdf-114",
    "nom": "Restaurant Bal poussière",
    "categorie": "Restaurants",
    "lat": 9.63783,
    "lng": -13.61849,
    "telephone": null,
    "quartier": "Lambanyi",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-115",
    "nom": "Restaurant Big Fataya",
    "categorie": "Restaurants",
    "lat": 9.58482,
    "lng": -13.65924,
    "telephone": "+224627898120",
    "quartier": "Gbessia Centre",
    "commune": "Matoto"
  },
  {
    "id": "pdf-116",
    "nom": "Restaurant Heroes Coffee",
    "categorie": "Restaurants",
    "lat": 9.60551,
    "lng": -13.64846,
    "telephone": "+224623050512",
    "quartier": "Kipé",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-117",
    "nom": "Restaurant Istanbul",
    "categorie": "Restaurants",
    "lat": 9.50845,
    "lng": -13.712,
    "telephone": "+224655909090",
    "quartier": "Manquepas",
    "commune": "Kaloum"
  },
  {
    "id": "pdf-118",
    "nom": "Restaurant Le Beau Village",
    "categorie": "Restaurants",
    "lat": 9.60582,
    "lng": -13.6003,
    "telephone": "+224666661333",
    "quartier": "Yimbaya Tannerie",
    "commune": "Matoto"
  },
  {
    "id": "pdf-119",
    "nom": "Restaurant Yopougon",
    "categorie": "Restaurants",
    "lat": 9.6058,
    "lng": -13.64752,
    "telephone": "+224620527617",
    "quartier": "Kipé",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-120",
    "nom": "Sheraton Grand Conakry",
    "categorie": "Restaurants",
    "lat": 9.60682,
    "lng": -13.65359,
    "telephone": "+224624931212",
    "quartier": "Kipé",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-121",
    "nom": "Station Total Fossedè",
    "categorie": "Stations-service",
    "lat": 9.66409,
    "lng": -13.5927,
    "telephone": null,
    "quartier": "Yattaya Centre",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-122",
    "nom": "Station Total Matoto",
    "categorie": "Stations-service",
    "lat": 9.61089,
    "lng": -13.59579,
    "telephone": null,
    "quartier": "Matoto",
    "commune": "Matoto"
  },
  {
    "id": "pdf-123",
    "nom": "Station Total T2 Kipé",
    "categorie": "Stations-service",
    "lat": 9.60534,
    "lng": -13.64851,
    "telephone": null,
    "quartier": "T2 Kipé",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-124",
    "nom": "Station Total Wassa Wassa",
    "categorie": "Stations-service",
    "lat": 9.64121,
    "lng": -13.56345,
    "telephone": null,
    "quartier": "Wassa Wassa",
    "commune": "Matoto"
  },
  {
    "id": "pdf-125",
    "nom": "Station Total Yimbaya",
    "categorie": "Stations-service",
    "lat": 9.6029,
    "lng": -13.60162,
    "telephone": null,
    "quartier": "État civil Matoto",
    "commune": "Matoto"
  },
  {
    "id": "pdf-126",
    "nom": "TotalEnergies (point OSM près de Bonfi)",
    "categorie": "Stations-service",
    "lat": 9.56299,
    "lng": -13.63888,
    "telephone": null,
    "quartier": "Bonfi",
    "commune": "Matam"
  },
  {
    "id": "pdf-127",
    "nom": "TotalEnergies Kissosso",
    "categorie": "Stations-service",
    "lat": 9.63362,
    "lng": -13.5723,
    "telephone": "+224620845916",
    "quartier": "Kissosso",
    "commune": "Matoto"
  },
  {
    "id": "pdf-128",
    "nom": "TotalEnergies Lambanyi",
    "categorie": "Stations-service",
    "lat": 9.63713,
    "lng": -13.61859,
    "telephone": "+224628686916",
    "quartier": "Lambanyi",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-129",
    "nom": "TotalEnergies Le Prince Cosa",
    "categorie": "Stations-service",
    "lat": 9.60638,
    "lng": -13.61249,
    "telephone": "+224628686932",
    "quartier": "Cosa",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-130",
    "nom": "TotalEnergies Oasis",
    "categorie": "Stations-service",
    "lat": 9.5005125,
    "lng": -13.7218281,
    "telephone": "+224628686908",
    "quartier": "Dixinn Oasis",
    "commune": "Dixinn"
  },
  {
    "id": "pdf-131",
    "nom": "TotalEnergies T2 Kipé",
    "categorie": "Stations-service",
    "lat": 9.60534,
    "lng": -13.64851,
    "telephone": null,
    "quartier": "Kipé",
    "commune": "Ratoma"
  },
  {
    "id": "pdf-132",
    "nom": "TotalEnergies Yimbaya Rond Point",
    "categorie": "Stations-service",
    "lat": 9.6029,
    "lng": -13.60162,
    "telephone": null,
    "quartier": "Yimbaya",
    "commune": "Matoto"
  }
]
const alias = new Set(['pdf-015','pdf-123','pdf-125'])
const aControler = new Set(['pdf-011','pdf-013','pdf-022','pdf-059','pdf-115','pdf-130'])
export const REPERTOIRE_CLIENT: Etablissement[] = lignes.filter(e => !alias.has(e.id)).map(e => ({
  ...e, adresse: null, description: aControler.has(e.id)
    ? 'Position ou existence à confirmer en priorité avec l’établissement avant utilisation définitive.'
    : 'Coordonnées du répertoire SILA du 8 décembre 2026. Contrôle terrain recommandé avant publication définitive.',
  whatsapp: null, siteWeb: null, horaires: null, services: [], photoUrl: null, photoCredit: null,
  source: 'Répertoire SILA fourni le 08/12/2026 — coordonnées non certifiées sur le terrain',
  sourceUrl: null, verifieLe: null, statut: 'reference',
}))
