// Documents juridiques de SILA — PROJETS, non validés juridiquement.
// Les passages entre [[double crochets]] sont des champs à compléter par l'éditeur
// (ils sont surlignés dans l'interface). Ne pas les remplacer par des valeurs inventées.
// Chaque affirmation technique reflète le code réel au 29/11/2026 :
// - collecte GPS : lib/sila-collecte.ts, components/sila/collecte-runner.tsx (aucun envoi serveur)
// - cookies : lib/server/flotte-identite.ts (sila_uid), lib/infos-store.ts (sila_aid)
// - Flotte : db/migrations (transport_demandes, flotte_entreprises, flotte_abonnements)
// - comptes : components/sila/sila-provider.tsx (profil stocké sur l'appareil, code SMS de test)
// - admin : proxy.ts (authentification HTTP Basic, pas de journal d'accès)
// - mesure d'audience : app/layout.tsx (Vercel Analytics, production uniquement)
// Ne déclarer aucune pratique, garantie ou durée qui n'est pas implémentée.

export type Bloc =
  | { type: 'p'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'note'; text: string }
  | { type: 'table'; head: [string, string, string]; rows: [string, string, string][] }

export type Section = { titre: string; blocs: Bloc[] }

export type DocumentLegal = {
  slug: string
  titre: string
  resume: string
  version: string
  sections: Section[]
}

const MISE_A_JOUR = 'Projet du 29 novembre 2026'
const CONTACT = 'corporationsila@gmail.com'

const AVERTISSEMENT: Bloc = {
  type: 'note',
  text: "Projet de document, non encore validé par un juriste. Il décrit le fonctionnement réel de SILA à la date indiquée et pourra évoluer avant sa version définitive. Les champs surlignés restent à compléter.",
}

const EDITEUR: Bloc = {
  type: 'list',
  items: [
    'Société exploitante : SILA SARLU, société à responsabilité limitée unipersonnelle de droit guinéen',
    'Capital social : [[montant du capital social]] GNF',
    'Siège social : [[adresse du siège]], Conakry, Guinée',
    'RCCM : [[numéro RCCM]]',
    'NIF : [[numéro d’identification fiscale]]',
    'Directeur de la publication : le gérant de SILA SARLU',
    `Contact : ${CONTACT}`,
  ],
}

export const DOCUMENTS: DocumentLegal[] = [
  {
    slug: 'confidentialite',
    titre: 'Politique de confidentialité',
    resume: 'Données collectées, finalités, durées et vos droits',
    version: MISE_A_JOUR,
    sections: [
      {
        titre: 'Responsable du traitement',
        blocs: [
          AVERTISSEMENT,
          { type: 'p', text: 'Le responsable du traitement des données personnelles traitées via SILA est :' },
          EDITEUR,
          { type: 'p', text: `Contact pour la protection des données : ${CONTACT}.` },
        ],
      },
      {
        titre: 'Principe général',
        blocs: [
          {
            type: 'p',
            text: "SILA est conçue pour collecter le moins de données possible. Le trafic, les axes, les prévisions et l'annuaire des services s'utilisent sans transmettre de donnée personnelle à SILA. Les données de déplacement restent sur votre appareil.",
          },
        ],
      },
      {
        titre: 'Votre profil et votre compte',
        blocs: [
          {
            type: 'list',
            items: [
              'Lors de l’inscription, SILA vous demande votre pays, votre numéro de téléphone, votre nom et, si vous le souhaitez, votre véhicule.',
              'À ce jour, ces informations sont enregistrées uniquement sur votre appareil (stockage local du navigateur). Elles ne sont pas envoyées aux serveurs de SILA.',
              'La vérification du numéro par code SMS est en cours de mise en place : aucun SMS n’est encore envoyé et aucun prestataire SMS ne reçoit votre numéro.',
              'Lorsque les comptes seront enregistrés sur nos serveurs, cette politique sera mise à jour avant l’activation, et vous en serez informé dans l’application.',
            ],
          },
        ],
      },
      {
        titre: 'Géolocalisation et « Je bouge »',
        blocs: [
          {
            type: 'p',
            text: "SILA utilise votre position dans deux cas, et toujours après l'autorisation de votre téléphone :",
          },
          {
            type: 'list',
            items: [
              'Affichage de votre position sur la carte : la position est lue en direct pour centrer la carte et calculer les distances (stations, services). Elle n’est ni enregistrée ni envoyée.',
              '« Je bouge » (offre Sila Ultime) : enregistrement de vos déplacements pour estimer la vitesse de circulation sur les axes suivis. Cette fonction demande en plus votre accord explicite dans SILA ; cet accord et son retrait sont horodatés sur votre appareil.',
            ],
          },
          { type: 'p', text: 'Fonctionnement de « Je bouge » :' },
          {
            type: 'list',
            items: [
              'Données relevées : latitude, longitude, heure, précision estimée et vitesse lorsque le téléphone la fournit, au maximum un point toutes les 2 secondes.',
              'La collecte ne fonctionne que lorsque SILA est ouverte à l’écran. SILA demande au téléphone de garder l’écran allumé pendant la collecte. Elle s’arrête dès que vous touchez « Arrêter », que vous fermez SILA ou que vous retirez l’autorisation.',
              'Filtrage sur l’appareil : sont écartés les points trop imprécis (plus de 60 m), trop rapprochés, les sauts de plus de 400 m, les vitesses supérieures à 140 km/h et les points situés à plus de 45 m d’un axe suivi.',
              'Rattachement : chaque point retenu est associé au tronçon le plus proche, afin de calculer une vitesse moyenne par tronçon.',
              'Stockage : uniquement sur votre appareil. À ce jour, aucune donnée de déplacement n’est envoyée aux serveurs de SILA.',
            ],
          },
          { type: 'p', text: 'À pied ou en véhicule :' },
          {
            type: 'list',
            items: [
              '« Je bouge » est destiné aux déplacements en véhicule (voiture, taxi, moto, bus).',
              'SILA ne distingue pas encore automatiquement la marche du véhicule. Un trajet à pied le long d’un axe peut donc être enregistré et fausser l’estimation de vitesse de ce tronçon. Arrêtez « Je bouge » lorsque vous marchez.',
              'Une détection automatique du mode de déplacement est prévue. Lorsqu’elle sera active, les trajets reconnus comme à pied seront écartés, et ce document sera mis à jour.',
            ],
          },
          {
            type: 'note',
            text: "Lorsque les mesures seront partagées avec nos serveurs, seules les vitesses moyennes par tronçon seront transmises, sans votre trajet complet ni votre identité, et seulement après une nouvelle information dans l'application.",
          },
        ],
      },
      {
        titre: 'Flotte : demandes de transport',
        blocs: [
          {
            type: 'list',
            items: [
              'Lorsque vous adressez une demande de transport de marchandises, SILA enregistre sur ses serveurs : votre nom et votre numéro de téléphone, les lieux de départ et d’arrivée, la nature, la quantité et le poids de la marchandise, le type de véhicule souhaité, la date souhaitée, les tarifs proposés, les messages échangés et l’historique des statuts.',
              'Votre demande et vos coordonnées sont transmises aux seuls transporteurs que vous avez sollicités, afin qu’ils puissent vous répondre.',
              'Vos demandes sont reliées à votre appareil par un identifiant technique aléatoire (cookie sila_uid), sans compte.',
              'Ces données ne sont ni vendues ni utilisées à des fins publicitaires.',
            ],
          },
        ],
      },
      {
        titre: 'Informations communautaires',
        blocs: [
          {
            type: 'p',
            text: "Lorsque vous publiez une information (accident, travaux, contrôle…), son contenu, sa localisation et son heure sont publiés de façon anonyme. Pour limiter les abus, SILA conserve une empreinte chiffrée d'un identifiant technique (cookie sila_aid), qui ne permet pas de vous identifier.",
          },
        ],
      },
      {
        titre: 'Partenaires, stations et administrateurs',
        blocs: [
          {
            type: 'list',
            items: [
              'Transporteurs (Flotte Pro) : nom de l’entreprise, logo, coordonnées professionnelles, véhicules publiés, zones desservies, abonnement, demandes reçues et échanges. Le profil et les véhicules publiés sont visibles par les utilisateurs de SILA ; les coordonnées ne sont communiquées qu’aux clients ayant adressé une demande.',
              'Stations TotalEnergies : SILA affiche des informations sur les stations (nom, adresse, position, services, disponibilité des carburants, heure de mise à jour). Ce sont des informations sur des établissements, pas sur des personnes. Aucun nom ni numéro personnel de gérant ou d’employé n’est publié.',
              'Administrateurs SILA : l’accès à l’espace d’administration est protégé par un identifiant et un mot de passe, réservés aux personnes habilitées. Les administrateurs n’utilisent les données qu’ils consultent que pour l’exploitation du service.',
              'Chaque partenaire peut demander l’accès, la rectification ou la suppression des données qui le concernent, dans les mêmes conditions que les utilisateurs.',
            ],
          },
        ],
      },
      {
        titre: 'Finalités et bases légales',
        blocs: [
          {
            type: 'table',
            head: ['Finalité', 'Données', 'Base légale'],
            rows: [
              ['Estimation du trafic (« Je bouge »)', 'Position, vitesse (sur l’appareil)', 'Consentement'],
              ['Mise en relation Flotte', 'Demande, coordonnées, échanges', 'Exécution du service demandé'],
              ['Espace transporteur et abonnement Pro', 'Entreprise, véhicules, abonnement', 'Contrat'],
              ['Prévention des abus', 'Identifiants techniques', 'Intérêt légitime'],
              ['Mesure d’audience agrégée', 'Pages vues, sans identifiant', 'Intérêt légitime'],
              ['Obligations comptables (après activation du paiement)', 'Pièces comptables', 'Obligation légale'],
            ],
          },
        ],
      },
      {
        titre: 'Durées de conservation',
        blocs: [
          {
            type: 'table',
            head: ['Données', 'Lieu', 'Durée'],
            rows: [
              ['Profil, trajets, mesures GPS, consentements', 'Votre appareil', 'Jusqu’à leur suppression par vous'],
              ['Session en cours', 'Votre appareil', 'Jusqu’à la fermeture de l’onglet'],
              ['Cookie sila_uid', 'Votre navigateur', '2 ans maximum'],
              ['Cookie sila_aid', 'Votre navigateur', '1 an maximum'],
              ['Demandes Flotte, espace transporteur', 'Serveur', 'Jusqu’à votre demande de suppression'],
              ['Pièces comptables (après activation du paiement)', 'Serveur', 'Durée légale applicable, à confirmer'],
            ],
          },
          {
            type: 'note',
            text: "SILA n'a pas encore mis en place de suppression automatique des données inactives sur ses serveurs. Une durée maximale de conservation sera fixée et appliquée techniquement ; d'ici là, vous pouvez demander la suppression à tout moment.",
          },
        ],
      },
      {
        titre: 'Destinataires et hébergement',
        blocs: [
          {
            type: 'list',
            items: [
              'Les personnes habilitées de SILA, dans la limite de leurs missions.',
              'Les transporteurs Flotte, uniquement pour les demandes que vous leur adressez.',
              'Vercel Inc. (États-Unis) : hébergement de l’application et mesure d’audience agrégée.',
              'Base de données PostgreSQL : [[nom et pays de l’hébergeur de la base de données]].',
            ],
          },
          {
            type: 'p',
            text: "Certaines données sont donc hébergées hors de Guinée. Les conditions d'encadrement de ces transferts au regard du droit guinéen sont en cours de vérification.",
          },
        ],
      },
      {
        titre: 'Sécurité',
        blocs: [
          {
            type: 'list',
            items: [
              'Connexions chiffrées (HTTPS).',
              'Cookies techniques inaccessibles au code de la page (HttpOnly), signés ou hachés avec une clé secrète côté serveur.',
              'Chaque demande Flotte n’est accessible qu’à son auteur et aux transporteurs sollicités.',
              'Espace d’administration protégé par mot de passe.',
              'En cas de violation de données, SILA informera les personnes concernées et l’autorité compétente dans les conditions prévues par la loi.',
            ],
          },
        ],
      },
      {
        titre: 'Vos droits',
        blocs: [
          {
            type: 'p',
            text: "Vous disposez d'un droit d'accès, de rectification, d'opposition et de suppression de vos données, ainsi que du droit de retirer votre consentement à tout moment.",
          },
          {
            type: 'list',
            items: [
              'Sur l’appareil : Profil › Paramètres › Mes données permet d’exporter vos données et de les supprimer immédiatement.',
              `Données sur nos serveurs : écrivez à ${CONTACT}.`,
              'Réclamation : vous pouvez saisir l’autorité guinéenne compétente en matière de protection des données personnelles.',
            ],
          },
        ],
      },
      {
        titre: 'Cadre applicable',
        blocs: [
          {
            type: 'p',
            text: "SILA est exploitée en Guinée. Le texte principal identifié est la loi L/2016/037/AN relative à la cybersécurité et à la protection des données à caractère personnel. Son application exacte à SILA et les formalités éventuelles restent à confirmer par un juriste.",
          },
          {
            type: 'p',
            text: "Le cadre juridique de chaque autre pays sera ajouté à ce document avant le lancement de SILA dans ce pays.",
          },
          { type: 'note', text: 'SILA ne revendique à ce jour aucune certification ni conformité réglementaire attestée par un tiers.' },
        ],
      },
    ],
  },
  {
    slug: 'cgu',
    titre: "Conditions générales d'utilisation",
    resume: "Règles d'usage de l'application",
    version: MISE_A_JOUR,
    sections: [
      {
        titre: 'Objet',
        blocs: [
          AVERTISSEMENT,
          {
            type: 'p',
            text: "Les présentes conditions encadrent l'utilisation de l'application SILA, exploitée par SILA SARLU. Utiliser SILA vaut acceptation de ces conditions.",
          },
        ],
      },
      {
        titre: 'Services proposés',
        blocs: [
          {
            type: 'list',
            items: [
              'Estimation de l’état de la circulation et prévisions par axe.',
              'Informations communautaires signalées par les usagers.',
              'Flotte : mise en relation pour le transport de marchandises.',
              'Services à proximité : Boutique Total, stations TotalEnergies, hôtels, pharmacies, tourisme.',
              'Offres Sila Standard (gratuite) et Sila Ultime, et offres professionnelles (voir les conditions générales de vente).',
            ],
          },
        ],
      },
      {
        titre: 'Nature des informations',
        blocs: [
          {
            type: 'p',
            text: "Les états de circulation, les temps de trajet, la disponibilité des carburants et les informations sur les services sont indicatifs. Ils peuvent être incomplets, inexacts ou en retard sur la réalité. Ils ne remplacent ni la signalisation, ni le code de la route, ni les consignes des autorités.",
          },
          { type: 'note', text: "Ne manipulez jamais votre téléphone en conduisant. Confiez-le à un passager ou consultez SILA à l'arrêt." },
        ],
      },
      {
        titre: '« Je bouge »',
        blocs: [
          {
            type: 'list',
            items: [
              'Activez « Je bouge » uniquement lors d’un déplacement en véhicule, et arrêtez-le à pied : la marche n’est pas encore détectée automatiquement.',
              'L’activation et l’arrêt se font avant de prendre le volant ou par un passager.',
              'La collecte fonctionne seulement lorsque SILA est ouverte et peut consommer davantage de batterie.',
            ],
          },
        ],
      },
      {
        titre: 'Obligations de l’utilisateur',
        blocs: [
          {
            type: 'list',
            items: [
              'Fournir des informations exactes, notamment le numéro de téléphone et le contenu des demandes de transport.',
              'Ne pas publier de contenus faux, injurieux, illicites ou portant atteinte à autrui.',
              'Ne pas demander le transport de marchandises interdites ou dangereuses sans respecter la réglementation.',
              'Ne pas perturber le service ni tenter d’accéder aux données d’autres utilisateurs.',
            ],
          },
        ],
      },
      {
        titre: 'Flotte : rôle de SILA',
        blocs: [
          {
            type: 'list',
            items: [
              'Transport de marchandises : vous décrivez votre besoin, les transporteurs sollicités vous proposent un tarif, et vous choisissez librement. Le contrat de transport est conclu directement entre vous et le transporteur.',
              'Transporteurs professionnels : ils publient leur profil et leurs véhicules, et répondent aux demandes. Ils sont seuls responsables de leurs tarifs, de leurs véhicules, de leurs autorisations, de leurs assurances et de l’exécution du transport.',
              'Location de véhicules : ce service n’est pas proposé sur SILA à ce jour. S’il est ouvert, des conditions spécifiques seront publiées avant.',
              'SILA n’est ni transporteur, ni loueur, ni partie au contrat. SILA n’encaisse aucun paiement de transport : le prix et son règlement sont convenus directement entre les parties.',
              'SILA ne garantit ni la disponibilité, ni l’état, ni la conformité des véhicules, ni la bonne exécution du transport. SILA peut retirer un transporteur dont le comportement est signalé comme frauduleux ou dangereux.',
            ],
          },
        ],
      },
      {
        titre: 'Boutique Total et stations',
        blocs: [
          {
            type: 'list',
            items: [
              'La Boutique Total présente les rayons disponibles dans les stations TotalEnergies équipées d’une boutique. L’offre et les prix varient selon la station.',
              'Aucune commande, aucun achat et aucun paiement ne sont réalisés via SILA à ce jour. Les achats ont lieu directement en station, auprès de son exploitant, qui est seul vendeur et seul responsable des produits, des prix, des garanties et du service après-vente.',
              'La disponibilité de l’essence et du gasoil est indicative, avec l’heure de sa dernière mise à jour. Elle peut avoir changé depuis.',
              'Relation commerciale entre SILA et TotalEnergies : [[nature de l’accord éventuel, ou « aucune à ce jour »]].',
              'Si la commande ou le paiement en ligne sont ouverts, les conditions de vente correspondantes (commandes, paiements, commissions éventuelles, retrait, réclamations) seront publiées avant leur activation.',
              'TotalEnergies et ses logos sont des marques de leur titulaire, utilisées pour désigner ses stations.',
            ],
          },
        ],
      },
      {
        titre: 'Responsabilité',
        blocs: [
          {
            type: 'p',
            text: "SILA s'efforce d'assurer un service disponible et fiable, sans pouvoir le garantir. Sa responsabilité est limitée dans la mesure permise par la loi applicable, sans exclure les droits que la loi reconnaît impérativement au consommateur. L'utilisateur reste seul responsable de sa conduite et du respect du code de la route.",
          },
        ],
      },
      {
        titre: 'Suspension et modification',
        blocs: [
          {
            type: 'p',
            text: "SILA peut suspendre l'accès d'un utilisateur ou d'un partenaire qui ne respecte pas ces conditions, et faire évoluer le service. Toute modification substantielle des conditions est signalée dans l'application avant son entrée en vigueur.",
          },
        ],
      },
      {
        titre: 'Droit applicable',
        blocs: [
          {
            type: 'p',
            text: "Les présentes conditions sont régies par le droit guinéen. En cas de litige, une solution amiable est recherchée en priorité. À défaut, le litige est porté devant le Tribunal de commerce de Conakry, sous réserve des règles impératives protégeant le consommateur, notamment celles relatives à la juridiction compétente.",
          },
        ],
      },
    ],
  },
  {
    slug: 'cgv',
    titre: 'Conditions générales de vente',
    resume: 'Abonnements, niveaux SILA et offres professionnelles',
    version: MISE_A_JOUR,
    sections: [
      {
        titre: 'Champ d’application',
        blocs: [
          AVERTISSEMENT,
          {
            type: 'p',
            text: "Ces conditions s'appliquent aux offres payantes de SILA SARLU. Le paiement en ligne n'est pas encore activé : aucun montant ne peut être payé dans l'application à ce jour, et le changement d'offre y est une démonstration sans facturation.",
          },
        ],
      },
      {
        titre: 'Niveaux SILA',
        blocs: [
          {
            type: 'table',
            head: ['Offre', 'Pour qui', 'Prix'],
            rows: [
              ['Sila Standard', 'Tous : trafic, axes, services, véhicules', 'Gratuit'],
              ['Sila Ultime', 'Conducteurs réguliers : « Je bouge », itinéraires alternatifs, statistiques, alertes', '50 000 GNF par mois'],
              ['Flotte Pro', 'Transporteurs : profil visible, demandes de transport, tarifs, messagerie', '1 000 000 GNF par mois'],
              ['Sila Data', 'Études et décideurs : données de mobilité agrégées et rapports', 'Sur devis'],
            ],
          },
          {
            type: 'p',
            text: "Le contenu exact de chaque offre est celui affiché dans la rubrique Abonnements au moment de la souscription. Les prix sont en francs guinéens (GNF). SILA SARLU n'est pas assujettie à la TVA à ce jour : les prix affichés sont des prix nets.",
          },
        ],
      },
      {
        titre: 'Souscription et paiement',
        blocs: [
          {
            type: 'list',
            items: [
              'Moyens de paiement prévus : mobile money via Chap Chap Pay, et carte bancaire via un prestataire agréé. SILA ne conservera ni numéro de carte, ni code de compte mobile money.',
              'Le prix total est affiché avant la validation du paiement.',
              'L’offre est activée dès la confirmation du paiement par le prestataire.',
              'Un reçu est envoyé après chaque paiement confirmé.',
              'Sila Data fait l’objet d’un devis et d’un contrat spécifique.',
            ],
          },
        ],
      },
      {
        titre: 'Durée et renouvellement',
        blocs: [
          {
            type: 'list',
            items: [
              'Durée : un mois à compter de la confirmation du paiement.',
              'Aucun renouvellement automatique : l’offre prend fin à l’échéance. Pour continuer, vous effectuez un nouveau paiement.',
              'Aucun prélèvement n’est effectué sans action de votre part.',
              'À l’échéance, vous revenez automatiquement à Sila Standard (ou à un espace transporteur non visible pour Flotte Pro), sans perte de vos données sur l’appareil.',
              'Une éventuelle période d’essai est indiquée avant la souscription, avec sa durée et ses conditions.',
            ],
          },
        ],
      },
      {
        titre: 'Remboursement',
        blocs: [
          { type: 'p', text: 'Vous êtes remboursé intégralement, sur demande, dans les cas suivants :' },
          {
            type: 'list',
            items: [
              'paiement débité mais offre non activée ;',
              'double paiement ou erreur de montant ;',
              'fonction principale de l’offre indisponible du fait de SILA pendant plus de 72 heures consécutives : remboursement au prorata de la période d’indisponibilité, ou prolongation équivalente si vous la préférez ;',
              'modification défavorable du contenu de l’offre en cours de mois que vous refusez : remboursement au prorata de la période restante.',
            ],
          },
          {
            type: 'p',
            text: "En dehors de ces cas, un mois commencé et utilisé n'est pas remboursé. Le remboursement est effectué par le moyen de paiement utilisé, dans un délai cible de 14 jours après validation de la demande.",
          },
          {
            type: 'note',
            text: "Ces règles ne limitent pas les droits que la loi de votre pays vous reconnaît en tant que consommateur, notamment un éventuel droit de rétractation et les garanties légales, qui s'appliquent en tout état de cause.",
          },
        ],
      },
      {
        titre: 'Engagements des transporteurs Flotte Pro',
        blocs: [
          {
            type: 'list',
            items: [
              'Publier des informations exactes sur l’entreprise et ses véhicules, et disposer des autorisations et assurances exigées pour le transport proposé.',
              'Répondre aux demandes de bonne foi et respecter les tarifs acceptés par le client.',
              'Utiliser les coordonnées des clients uniquement pour traiter leur demande.',
              'L’abonnement Flotte Pro rémunère la visibilité et les outils. SILA ne perçoit aucune commission sur le prix des transports.',
            ],
          },
        ],
      },
      {
        titre: 'Réclamations',
        blocs: [{ type: 'p', text: `Adressez vos demandes de remboursement et réclamations à ${CONTACT}, en indiquant le numéro utilisé pour le paiement et la date.` }],
      },
    ],
  },
  {
    slug: 'mentions-legales',
    titre: 'Mentions légales',
    resume: 'Société exploitante, hébergeur et propriété intellectuelle',
    version: MISE_A_JOUR,
    sections: [
      { titre: 'Société exploitante', blocs: [AVERTISSEMENT, EDITEUR] },
      {
        titre: 'Hébergement',
        blocs: [
          {
            type: 'list',
            items: [
              'Application : Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis.',
              'Base de données : [[nom, adresse et pays de l’hébergeur de la base de données]].',
            ],
          },
        ],
      },
      {
        titre: 'Propriété intellectuelle',
        blocs: [
          {
            type: 'p',
            text: "La marque SILA, son logo, l'interface et les contenus originaux appartiennent à SILA SARLU ou sont utilisés avec autorisation. Toute reproduction non autorisée est interdite. Les marques de tiers, dont TotalEnergies, appartiennent à leurs titulaires respectifs.",
          },
        ],
      },
      {
        titre: 'Données cartographiques',
        blocs: [
          {
            type: 'p',
            text: 'Certaines données routières proviennent d’OpenStreetMap, © les contributeurs OpenStreetMap, sous licence ODbL (opendatacommons.org/licenses/odbl).',
          },
        ],
      },
    ],
  },
  {
    slug: 'cookies',
    titre: 'Politique des cookies',
    resume: 'Cookies et stockage sur votre appareil',
    version: MISE_A_JOUR,
    sections: [
      {
        titre: 'Ce que SILA utilise',
        blocs: [
          AVERTISSEMENT,
          {
            type: 'p',
            text: "SILA n'utilise aucun cookie publicitaire ni traceur tiers. Seuls des éléments techniques, nécessaires au fonctionnement, sont déposés.",
          },
          {
            type: 'table',
            head: ['Nom', 'Rôle', 'Durée'],
            rows: [
              ['sila_uid (cookie)', 'Relie vos demandes Flotte à votre appareil ; signé, HttpOnly', '2 ans'],
              ['sila_aid (cookie)', 'Limite les abus sur les informations communautaires ; HttpOnly', '1 an'],
              ['Stockage local', 'Profil, véhicules, consentement, trajets et mesures GPS, préférences', 'Jusqu’à suppression'],
              ['Stockage de session', 'Session en cours dans l’application', 'Fermeture de l’onglet'],
            ],
          },
          {
            type: 'p',
            text: "Mesure d'audience : sur le site en ligne, SILA utilise Vercel Analytics, qui compte les pages vues de façon agrégée, sans cookie et sans identifier les visiteurs.",
          },
        ],
      },
      {
        titre: 'Gérer ou supprimer',
        blocs: [
          {
            type: 'p',
            text: 'Profil › Paramètres › Mes données › « Tout supprimer sur cet appareil » efface le stockage local et le stockage de session de SILA. Les cookies se suppriment dans les réglages de votre navigateur ; vos demandes Flotte en cours ne seront alors plus accessibles depuis cet appareil.',
          },
        ],
      },
    ],
  },
  {
    slug: 'suppression-donnees',
    titre: 'Suppression des données et du compte',
    resume: 'Comment effacer vos données',
    version: MISE_A_JOUR,
    sections: [
      {
        titre: 'Sur votre appareil, immédiatement',
        blocs: [
          AVERTISSEMENT,
          {
            type: 'list',
            items: [
              'Ouvrez Profil › Paramètres › Mes données.',
              '« Exporter » vous permet d’obtenir une copie au préalable.',
              '« Effacer les trajets » supprime les trajets et mesures GPS.',
              '« Tout supprimer sur cet appareil » efface aussi votre profil, vos véhicules, le consentement et les préférences.',
            ],
          },
          {
            type: 'p',
            text: "Ces données n'étant pas envoyées à SILA, leur suppression sur l'appareil est immédiate et définitive : SILA n'en détient aucune copie.",
          },
        ],
      },
      {
        titre: 'Données sur nos serveurs',
        blocs: [
          {
            type: 'p',
            text: `Pour supprimer vos demandes Flotte ou votre espace transporteur, écrivez à ${CONTACT} en précisant le numéro de téléphone utilisé.`,
          },
          {
            type: 'list',
            items: [
              'SILA peut vous demander de confirmer que vous êtes bien la personne concernée avant d’agir.',
              'Votre demande est traitée dans les meilleurs délais, et au plus tard dans le délai fixé par la loi applicable.',
              'Seules les données qu’une obligation légale impose de conserver (par exemple, après l’activation du paiement, les pièces comptables) sont gardées, pendant la durée requise.',
              'Un bouton de suppression du compte dans l’application est prévu ; il sera ajouté lorsque les comptes seront enregistrés sur nos serveurs.',
            ],
          },
        ],
      },
      {
        titre: 'Données inactives',
        blocs: [
          {
            type: 'p',
            text: "Aucune suppression automatique n'est encore en place sur nos serveurs. Une durée maximale de conservation sera fixée, appliquée techniquement, puis indiquée ici.",
          },
        ],
      },
    ],
  },
]

export const trouverDocument = (slug: string) => DOCUMENTS.find((d) => d.slug === slug)
