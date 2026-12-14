# Compilation de publication SILA
Branche mobile-store-build, séparée de main. Android conserve gn.sila.app. iOS utilise la variable IOS_BUNDLE_ID, à confirmer dans la fiche App Store Connect (l'identifiant communiqué est silamobilite.app). URL Web : https://sila.afrikadema.com. Version 1.0.0, numéro 2 proposé, à augmenter si déjà utilisé.

## Android
Environnement GitHub production : ANDROID_KEYSTORE_BASE64, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS, ANDROID_KEY_PASSWORD. Ne jamais versionner le keystore.

## iOS
Dans GitHub Settings > Environments > production, ajouter la variable IOS_BUNDLE_ID (identifiant exact de la fiche Apple) et les secrets APPLE_TEAM_ID, ASC_ISSUER_ID, ASC_KEY_ID, ASC_PRIVATE_KEY_P8 (contenu intégral du fichier p8, non encodé). Une clé d'équipe autorisée à gérer la signature est nécessaire. Xcode gère automatiquement les certificats et profils quand les autorisations le permettent. Aucune révocation de certificat n'est effectuée par le workflow. Aucun upload App Store automatique : l'IPA signé et l'archive sont publiés comme artefacts GitHub après validation. En cas d'échec de la signature automatique, vérifier les droits ou utiliser une signature manuelle avec certificat p12 et profil App Store. Aucun secret dans le dépôt.

Les anciens binaires de dist ne sont pas destinés à la publication. Vérifier les achats intégrés et le backend en ligne avant soumission.