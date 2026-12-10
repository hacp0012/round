Variables d'environnement à renseigner dans votre Dashboard Zenbase

Ajoutez ces clés dans Zenbase Dashboard → App Secrets (ou Variables d'environnement de maishapay-payments) — elles ne transitent jamais par le frontend :

| Variable Zenbase             | Requis     | Valeur / Exemple                                                                                   |
| ---------------------------- | ---------- | -------------------------------------------------------------------------------------------------- |
| `MAISHAPAY_PUBLIC_KEY`       | Oui        | `MP-LIVEPK-...` (votre clé publique Live)                                                          |
| `MAISHAPAY_SECRET_KEY`       | Oui        | `MP-LIVESK-...` (votre clé secrète Live)                                                           |
| `MAISHAPAY_GATEWAY_MODE`     | Recommandé | `1` (Live — valeur par défaut)                                                                     |
| `MAISHAPAY_BEARER_TOKEN`     | Optionnel  | Votre token Bearer si votre compte v2 / B2C l'exige                                                |
| `MAISHAPAY_CALLBACK_URL`     | Optionnel  | `https://<votre-domaine>/payment/callback`                                                         |
| `MAISHAPAY_WEBHOOK_SECRET`   | Optionnel  | Jeton secret pour sécuriser les callbacks serveur                                                  |
| `MAISHAPAY_CARD_ENABLED`     | Phase 2    | `false` (actuellement) → passez à `true` pour activer Visa / Mastercard (Diaspora) sans redéployer |
| `MAISHAPAY_CARD_FEE_PERCENT` | Optionnel  | `3.5` (commission carte en %, défaut 3,5 % ; Mobile Money = 2,5 %)                                 |

(Si votre compte marchand MaishaPay utilise un chemin d'endpoint personnalisé, MAISHAPAY_MOBILE_ENDPOINT, MAISHAPAY_CARD_ENDPOINT, MAISHAPAY_B2C_ENDPOINT et MAISHAPAY_STATUS_ENDPOINT sont également surchargeables via les mêmes variables d'environnement.)

Pour protéger vos variables d'environnement sur un dépôt public tout en permettant à GitHub Actions (et Vercel) de compiler votre application Vite, **ne poussez jamais votre fichier `.env` sur GitHub**. À la place, stockez vos valeurs dans les **GitHub Secrets** : GitHub les injectera de manière invisible pendant le `npm run build`.

### Étape 1 : Exclure le fichier `.env` de Git

Vérifiez que votre fichier `.gitignore` à la racine du projet contient bien les règles suivantes pour empêcher l'envoi accidentel de vos secrets :

```text
# Fichiers d'environnement locaux
.env
.env.local
.env.*.local

```

_(Si vous avez déjà envoyé un `.env` dans un commit précédent, supprimez-le de l'historique Git avec `git rm --cached .env` puis faites un commit)._

---

### Étape 2 : Enregistrer vos variables dans GitHub Secrets

1. **Ouvrir les paramètres du dépôt:** Sur GitHub.com.
   Allez sur votre dépôt GitHub, cliquez sur l'onglet **Settings** (en haut à droite), puis dans le menu de gauche allez dans **Secrets and variables** > **Actions**.
   _Verification:_ La page "Actions secrets and variables" s'affiche avec un bouton vert **New repository secret**.

2. **Créer chaque secret:** 1 secret par variable.
   Cliquez sur **New repository secret**. Dans **Name**, entrez le nom exact de votre variable (ex. `VITE_API_URL` ou `VITE_SUPABASE_KEY`). Dans **Secret**, collez la valeur correspondante (sans guillemets inutiles), puis cliquez sur **Add secret**. Répétez pour chaque ligne de votre `.env`.
   _Verification:_ Vos variables apparaissent dans la liste "Repository secrets" avec leur valeur masquée.

---

### Étape 3 : Injecter les secrets dans votre workflow GitHub Actions

Modifiez l'étape `Build application` de votre fichier `.github/workflows/...yml` pour lui passer vos secrets via le bloc `env:` :

```yaml
- name: Build application
  run: npm run build
  env:
    VITE_API_URL: ${{ secrets.VITE_API_URL }}
    VITE_API_KEY: ${{ secrets.VITE_API_KEY }}
    # Ajoutez ici toutes vos autres variables sur le même modèle
```

Lors de l'exécution, Vite lira ces variables système exactement comme s'il lisait un fichier `.env` local, tout en masquant leurs valeurs dans les journaux (logs) de GitHub Actions.

---

### Et pour Vercel ?

Vercel n'a pas besoin de votre fichier `.env` dans le dépôt GitHub. Sur votre tableau de bord **Vercel** :

1. Ouvrez votre projet et allez dans **Settings** > **Environment Variables**.
2. Ajoutez vos clés/valeurs (`VITE_...`) directement dans l'interface Vercel, puis redéployez.
