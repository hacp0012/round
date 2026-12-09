# Round — Plateforme de Cotisation Participative & Cagnotte Collective

**Round** est une application web progressive (**PWA**) dédiée à la **cotisation participative**, aux **collectes communautaires** et aux **cagnottes collectives** en République Démocratique du Congo (RDC) et à l'international.

> **Clarification conceptuelle :** Round **n'est pas une tontine rotative** (*circular ROSCA*). Il n'existe aucun cycle de rotation automatique entre participants : chaque collecte repose sur une **fiche de cotisation dédiée** (privée au sein d'un groupe ou publique ouverte à tous), dotée de son propre portefeuille et d'une traçabilité comptable immuable.

Pour une vue détaillée des flux, des entités relationnelles et des diagrammes Mermaid, consultez la documentation dédiée : **[`architecture-conceptuelle.md`](./architecture-conceptuelle.md)**.

---

## Table des matières

1. [Architecture fonctionnelle : les 4 Espaces](#1-architecture-fonctionnelle--les-4-espaces)
2. [Modèle de rôles cumulatif (RBAC)](#2-modèle-de-rôles-cumulatif-rbac)
3. [Règles métier & invariants clés](#3-règles-métier--invariants-clés)
4. [Moteur financier Mobile Money & Grand Livre](#4-moteur-financier-mobile-money--grand-livre)
5. [Expérience Mobile-First, PWA & Thèmes (Clair / Sombre)](#5-expérience-mobile-first-pwa--thèmes-clair--sombre)
6. [Stack technique & arborescence](#6-stack-technique--arborescence)
7. [Installation & scripts](#7-installation--scripts)
8. [Comptes de démonstration](#8-comptes-de-démonstration)

---

## 1. Architecture fonctionnelle : les 4 Espaces

La plateforme sépare strictement l'identité globale d'un utilisateur de ses permissions contextuelles à travers **4 espaces modulaires** :

| Espace | Routes principales | Public cible | Fonctions clés |
| :--- | :--- | :--- | :--- |
| **1. Espace Public** | `/public`, `/about`, `/contact` | Visiteurs & Membres | Découverte des cagnottes publiques actives et non expirées, filtres **USD / CDF**, recherche, contribution rapide par Mobile Money (nominative ou **anonyme**), fil d'activité en direct, pages institutionnelles *À propos* et *Contact*. |
| **2. Espace Membre** | `/member`, `/member/groups`, `/member/activity`, `/member/profile` | Membres connectés | Portail personnel mobile-first : cartes visuelles des groupes, gestion des invitations (accepter / refuser), cotisations prioritaires (obligatoires ou échéance proche), historique des reçus certifiés, gestion du profil et **préférences de thème Clair / Sombre**. |
| **3. Espace Gérant** | `/manager` | Membres Responsables (`manager`) | Studio de gestion accessible via « Basculer en mode Gérant » : création de groupes, invitations/retraits de membres **dans ses propres groupes uniquement**, création et clôture de fiches privées/publiques, suivi des paiements, portefeuilles par fiche et demandes de décaissement. |
| **4. Espace Administration** | `/admin`, `/admin/settings/contact`, `/admin/settings/about` | Administrateurs (`admin`) | Gouvernance et conformité : modération des fiches publiques (`pending_approval` → `active` / `rejected`), validation et exécution des retraits, gestion des comptes et rôles RBAC, audit du **Grand Livre immuable**, édition des pages *Contact* et *À propos*, boîte de réception des messages. |

Les parcours d'authentification (`/login`, `/register`, `/forgot-password`, avec identification par **téléphone `+243` par défaut** ou par **e-mail**) ainsi que la page d'erreur **404** utilisent un layout minimaliste dédié (`EmptyLayout`).

---

## 2. Modèle de rôles cumulatif (RBAC)

Les rôles globaux sont cumulatifs et complétés par des permissions contextuelles par groupe (`group_members`) :

| Rôle | Portée | Permissions héritées & spécifiques |
| :--- | :--- | :--- |
| **Visiteur** | Publique | Consulte les fiches publiques actives, contribue par Mobile Money (avec option anonyme), accède à *À propos* / *Contact*, crée un compte. |
| **Membre** (`member`) | Globale & Groupes | Droits Visiteur + accepte/refuse des invitations de groupes, accède aux fiches privées de ses groupes actifs, paie ses cotisations, télécharge ses reçus, règle son thème Clair/Sombre. |
| **Membre Responsable / Gérant** (`manager`) | Globale (attribuée par Admin) & Ses groupes | Hérite intégralement des droits **Membre** + crée des groupes, gère les membres de **ses propres groupes uniquement**, crée/édite/clôture des fiches privées et publiques, suit la trésorerie et soumet des demandes de retrait. |
| **Administrateur** (`admin`) | Plateforme entière | Gère les utilisateurs et promotions/suspensions RBAC, approuve ou rejette les fiches publiques (motif obligatoire), approuve et exécute les décaissements, audite le Grand Livre, administre les paramètres *Contact* et *À propos*. |

---

## 3. Règles métier & invariants clés

- **Consentement volontaire strict (Anti-abus) :** Aucun utilisateur n'est ajouté de force dans un groupe. Une invitation crée une entrée en statut `invited` qui **n'engage à aucune cotisation obligatoire** tant que le membre n'a pas cliqué sur *Accepter* (`active`). Quitter un groupe est bloqué tant qu'une fiche obligatoire en cours reste impayée.
- **Règle d'or d'isolation des Responsables :** Un Membre Responsable ne peut consulter les détails, modifier ou inviter/retirer des membres que dans les groupes dont il est propriétaire (`owner_id === currentUser.id`).
- **Modération des fiches publiques :**
  - Une fiche **privée** est publiée directement au statut `active` dans le groupe concerné.
  - Une fiche **publique** force `group_id = null` et `is_mandatory = false`, puis passe obligatoirement par `pending_approval` avant validation par un Administrateur (`active` ou `rejected` avec motif obligatoire).
  - **Protection anti-détournement post-approbation :** Modifier le titre, la description ou le montant cible d'une fiche publique déjà active la repasse automatiquement en `pending_approval`.
- **Anonymat complet sur les cagnottes publiques :** Lorsqu'un contributeur active l'option anonyme sur une fiche publique, son identité est masquée **partout** (fil public, reçus affichés aux tiers et vue de suivi du Responsable).
- **Étancheité des devises :** Les collectes et portefeuilles en **USD ($)** et en **CDF (FC)** sont strictement séparés sans conversion automatique implicite.

---

## 4. Moteur financier Mobile Money & Grand Livre

Conçu pour l'écosystème Mobile Money de la RDC, le module financier repose sur trois piliers :

1. **Agrégateur unifié & détection d'opérateur (`+243`) :**
   - **Vodacom M-Pesa** : préfixes `81`, `82`, `83`
   - **Airtel Money** : préfixes `97`, `98`, `99`
   - **Orange Money** : préfixes `84`, `85`, `89`
   - Frais de plateforme et passerelle transparents de **2,5 %**, calculés avant confirmation.
2. **Encaissement asynchrone sécurisé (USSD Push + Webhook idempotent) :**
   - Chaque tentative génère une référence unique (`RND-...`) en statut `pending`.
   - En architecture de production, la confirmation passe par un Webhook signé HMAC avec verrouillage transactionnel (`SELECT ... FOR UPDATE`) empêchant tout double crédit, complété par un mécanisme de vérification manuelle (*Vérifier mon paiement*).
3. **Grand Livre immuable (`ledger_entries`) & décaissement en 3 étapes :**
   - Chaque encaissement (`credit`) et chaque décaissement (`debit`) inscrit une ligne comptable immuable (`gross_amount`, `fee_amount`, `net_amount`, `balance_after`) liée au portefeuille de la fiche (`sheet_wallets`).
   - **Décaissement en 3 étapes :** (1) Demande du Responsable plafonnée au solde net disponible → (2) Contrôle et validation par l'Administrateur → (3) Exécution du transfert B2C Mobile Money et débit atomique du portefeuille.

---

## 5. Expérience Mobile-First, PWA & Thèmes (Clair / Sombre)

- **Design ergonomique mobile-first :** Typographie *Space Grotesk*, surfaces sans bordures superflues, transitions fluides entre pages (`fadeIn` / `fadeOut`), modales et *bottom sheets* fermables par geste tactile (glissement vers le bas), clic extérieur, touche `Échap` ou bouton système `Retour`.
- **Progressive Web App (PWA) :** Configurée via `vite-plugin-pwa` avec manifeste complet, service worker et icônes dédiées.
- **Gestion des thèmes Clair & Sombre :**
  - Le changement de thème est **exclusivement disponible dans les paramètres du compte utilisateur** (`/member/profile` → carte *Paramètres du compte*). Aucun sélecteur de thème global n'est exposé ailleurs dans l'interface.
  - La couleur de la barre de statut / barre de titre système PWA (`<meta name="theme-color">`, `apple-mobile-web-app-status-bar-style` et `theme_color` du manifeste) est **synchronisée dynamiquement** avec la couleur d'arrière-plan active :
    - **Mode Clair :** `#f2f3f5`
    - **Mode Sombre :** `#111113`
  - Un script d'initialisation synchrone dans `index.html` applique le thème sauvegardé (`localStorage`) avant le premier rendu pour éviter tout scintillement (*FOUC*).

---

## 6. Stack technique & arborescence

- **Front-end :** React 19, TypeScript, Vite 8
- **Styles & animations :** Tailwind CSS v4 (`@tailwindcss/vite`), `motion`, `lucide-react`
- **Routage & SEO :** `react-router` v8, gestion dynamique des balises `<title>` et métadonnées par page (`usePageMeta`)
- **PWA :** `vite-plugin-pwa`
- **Persistance locale (mode autonome) :** `localStorage` (`RoundContext` + `ThemeContext`)

```text
.
├── index.html                      # Point d'entrée HTML, script anti-FOUC & meta theme-color
├── vite.config.ts                  # Configuration Vite, Tailwind v4 et manifeste PWA
├── README.md                       # Documentation générale du projet
├── architecture-conceptuelle.md    # Architecture conceptuelle et diagrammes Mermaid
└── src/
    ├── App.tsx                     # Arbre de routes React Router & Providers globaux
    ├── index.css                   # Tokens Tailwind v4 & @custom-variant dark
    ├── context/
    │   ├── RoundContext.tsx        # État métier, RBAC, ledger, persistance locale
    │   └── ThemeContext.tsx        # Thème Clair/Sombre & synchro barre système PWA
    ├── layouts/
    │   ├── MainLayout.tsx          # Shell responsive (Sidebar desktop + Bottom Nav mobile)
    │   └── EmptyLayout.tsx         # Layout minimaliste (Auth & 404)
    ├── spaces/                     # 4 espaces modulaires (Public, Member, Manager, Admin)
    ├── pages/                      # Auth, À propos, Contact, Paramètres Admin, 404
    ├── components/                 # Bibliothèque modulaire de composants UI & métier
    ├── hooks/                      # Hooks réutilisables (useOverlayDismiss, usePageMeta…)
    ├── data/                       # Jeu de données initial réaliste (seedData.ts)
    ├── types/                      # Modèles TypeScript du domaine (round.ts)
    └── utils/                      # Formatage monétaire, détection opérateur, helpers
```

---

## 7. Installation & scripts

### Prérequis
- **Node.js** 20+ et **npm**

### Démarrage local

```bash
# 1. Installer les dépendances
npm install

# 2. Lancer le serveur de développement (port 3000)
npm run dev
```

### Commandes disponibles

| Script | Description |
| :--- | :--- |
| `npm run dev` | Démarre le serveur Vite sur `http://localhost:3000` |
| `npm run build` | Compile l'application et génère le bundle PWA dans `dist/` |
| `npm run preview` | Prévisualise le build de production localement |
| `npm run lint` | Vérifie les types TypeScript (`tsc --noEmit`) |

---

## 8. Comptes de démonstration

Des raccourcis de connexion rapide sont intégrés directement sur la page `/login` (mot de passe par défaut : `round2026`) :

| Profil | Rôle | Téléphone (RDC) | E-mail |
| :--- | :--- | :--- | :--- |
| **Grace Mukendi** | Membre (`member`) | `+243 81 452 1908` | `grace.mukendi@round.app` |
| **Patrick Kalala** | Membre Responsable (`manager`) | `+243 99 310 4420` | `patrick.kalala@round.app` |
| **Nadia Mbuyi** | Administrateur (`admin`) | `+243 84 720 1190` | `nadia.mbuyi@round.app` |
| **Jean-Luc Kabongo** | Membre Responsable (`manager`) | `+243 82 615 0043` | `jeanluc.kabongo@round.app` |
| **Mode Visiteur** | Non connecté (`visitor`) | — | Accès direct à `/public` |
