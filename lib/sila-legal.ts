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
  "slug": "confidentialite",
  "titre": "Politique de confidentialité",
  "resume": "Données collectées, finalités, conservation et vos droits",
  "version": "14 décembre 2026",
  "sections": [
    {
      "titre": "Responsable du traitement",
      "blocs": [
        {
          "type": "p",
          "text": "SILA est une application de mobilité exploitée par SILA SARLU, à Conakry, en Guinée. Pour toute question concernant vos données personnelles ou pour exercer vos droits, écrivez à corporationsila@gmail.com."
        }
      ]
    },
    {
      "titre": "Données et finalités",
      "blocs": [
        {
          "type": "list",
          "items": [
            "Compte : nom, numéro de téléphone, pays, ville, commune, offre, dates d'inscription et de connexion. Ces données permettent de créer et gérer votre compte, authentifier votre accès et fournir les services souscrits. Les comptes sont enregistrés côté serveur.",
            "Véhicules : catégorie, marque, modèle, année, couleur, immatriculation et usage, lorsque vous les renseignez. Ces informations servent aux fonctionnalités liées à vos véhicules.",
            "Abonnements et paiements : offre, montant, statut, dates et références de transaction pour gérer les droits d'accès et la facturation.",
            "Données techniques : cookies de session, identifiants techniques, événements et informations de connexion pour assurer le fonctionnement, la sécurité et la prévention des abus.",
            "SILA INFOS : contenu des signalements, lieu, date, confirmations et signalements d'abus. Les publications sont visibles par la communauté sans affichage du nom de l'auteur.",
            "Flotte : coordonnées, informations professionnelles, véhicules, demandes de transport, lieux de départ et d'arrivée, marchandises, tarifs et échanges, pour mettre en relation clients et transporteurs."
          ]
        }
      ]
    },
    {
      "titre": "Localisation et déplacements",
      "blocs": [
        {
          "type": "p",
          "text": "Avec votre autorisation, SILA accède à votre position pour afficher votre emplacement, calculer les distances et fournir des informations de mobilité. Lorsque vous activez « Je bouge », l'application peut relever la latitude, la longitude, l'heure, la précision et la vitesse, puis calculer des trajets et des mesures par tronçon. Ces informations sont stockées sur l'appareil par le module de collecte. Vous pouvez arrêter la collecte et retirer l'autorisation dans les réglages de votre appareil."
        },
        {
          "type": "p",
          "text": "Les mesures de circulation servent à produire des indications et statistiques de trafic. Les données de localisation précises ne sont pas destinées à être publiées avec votre identité."
        }
      ]
    },
    {
      "titre": "Destinataires et prestataires",
      "blocs": [
        {
          "type": "list",
          "items": [
            "Personnel habilité de SILA pour l'exploitation, l'assistance et la sécurité.",
            "Sakitoo SMS pour la vérification du numéro de téléphone lorsque l'intégration SMS est active.",
            "Chap Chap Pay pour le traitement des abonnements lorsque l'intégration de paiement est active ; les informations nécessaires à la transaction peuvent être transmises au prestataire.",
            "Hébergeurs et prestataires techniques, notamment PostgreSQL/Neon pour la base de données selon la configuration, et Vercel Analytics pour la mesure d'audience lorsque ce service est actif.",
            "Services cartographiques OpenStreetMap et fournisseurs de fonds de carte : les requêtes de carte peuvent transmettre des informations techniques, notamment l'adresse IP et les zones consultées.",
            "Transporteurs sollicités : informations nécessaires au traitement des demandes de transport ; profils professionnels et véhicules publiés accessibles aux utilisateurs."
          ]
        },
        {
          "type": "p",
          "text": "Les prestataires peuvent traiter les données en dehors de la Guinée. Des informations peuvent également être communiquées aux autorités lorsque la loi l'exige."
        }
      ]
    },
    {
      "titre": "Sécurité et conservation",
      "blocs": [
        {
          "type": "p",
          "text": "SILA utilise notamment des connexions HTTPS et des cookies de session signés et HttpOnly. Les accès aux espaces protégés font l'objet de contrôles d'autorisation."
        },
        {
          "type": "p",
          "text": "Les données du compte et les demandes de transport sont conservées pour la fourniture du service jusqu'à leur suppression, sous réserve des obligations légales. Aucune durée maximale automatique de conservation des comptes inactifs n'est confirmée. Les données de collecte locales sont limitées à 50 trajets, 500 mesures et 100 entrées de consentement, et peuvent être effacées depuis les paramètres. Les reçus de paiement, les mesures agrégées sans lien avec une personne et une empreinte technique de suppression peuvent être conservés après la suppression du compte selon les nécessités comptables, statistiques et de sécurité."
        }
      ]
    },
    {
      "titre": "Vos droits et suppression",
      "blocs": [
        {
          "type": "p",
          "text": "Vous pouvez demander l'accès, la rectification ou la suppression de vos données, vous opposer à certains traitements ou retirer votre consentement. Dans Profil > Paramètres > Mes données, vous pouvez exporter et effacer les données locales. La suppression du compte serveur est distincte de l'effacement local."
        },
        {
          "type": "p",
          "text": "Pour supprimer votre compte, utilisez la fonction de suppression dans les paramètres de SILA ou la page publique https://sila.afrikadema.com/legal/suppression-compte. La procédure en ligne vérifie votre numéro par code SMS. Vous pouvez également contacter corporationsila@gmail.com."
        },
        {
          "type": "p",
          "text": "Vous pouvez adresser une réclamation à l'autorité guinéenne compétente en matière de protection des données personnelles."
        }
      ]
    },
    {
      "titre": "Évolutions de cette politique",
      "blocs": [
        {
          "type": "p",
          "text": "Cette politique est actualisée lorsque les fonctionnalités ou les traitements de données évoluent. Pour toute question, contactez corporationsila@gmail.com."
        }
      ]
    }
  ]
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
