Variables d'environnement à renseigner dans votre Dashboard Zenbase

Ajoutez ces clés dans Zenbase Dashboard → App Secrets (ou Variables d'environnement de maishapay-payments) — elles ne transitent jamais par le frontend :

Variable Zenbase │ Requis │ Valeur / Exemple
──────────────────────────────────────────────────
MAISHAPAY_PUBLIC_KEY │ Oui │ MP-LIVEPK-... (votre clé publique Live)
MAISHAPAY_SECRET_KEY │ Oui │ MP-LIVESK-... (votre clé secrète Live)
MAISHAPAY_GATEWAY_MODE │ Recommandé │ 1 (Live — valeur par défaut)
MAISHAPAY_BEARER_TOKEN │ Optionnel │ Votre token Bearer si votre compte v2 / B2C l'exige
MAISHAPAY_CALLBACK_URL │ Optionnel │ https://<votre-domaine>/payment/callback
MAISHAPAY_WEBHOOK_SECRET │ Optionnel │ Jeton secret pour sécuriser les callbacks serveur
MAISHAPAY_CARD_ENABLED │ Phase 2 │ false (actuellement) → passez à true pour activer Visa / Mastercard (Diaspora) sans redéployer
MAISHAPAY_CARD_FEE_PERCENT │ Optionnel │ 3.5 (commission carte en %, défaut 3,5 % ; Mobile Money = 2,5 %)

(Si votre compte marchand MaishaPay utilise un chemin d'endpoint personnalisé, MAISHAPAY_MOBILE_ENDPOINT, MAISHAPAY_CARD_ENDPOINT, MAISHAPAY_B2C_ENDPOINT et MAISHAPAY_STATUS_ENDPOINT sont également surchargeables via les mêmes variables d'environnement.)
