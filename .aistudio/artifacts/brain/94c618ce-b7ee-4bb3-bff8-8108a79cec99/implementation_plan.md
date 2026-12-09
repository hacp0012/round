# Round — Routage, PWA, Authentification, Pages Institutionnelles & Administration

Ce plan définit la montée en puissance technique et fonctionnelle de **Round** avec un routage complet (`react-router`), la conformité PWA installable (`vite-plugin-pwa`), le SEO dynamique par page, de nouveaux composants interactifs globaux, des parcours d'authentification dédiés, des pages publiques institutionnelles éditables depuis l'Administration et l'anonymat complet des contributions publiques.

---

## Revue Utilisateur & Décisions Clés

> [!IMPORTANT]
> Les choix produit suivants ont été confirmés lors de notre échange initial et guident directement l'architecture ci-dessous :

- **Raccourcis comptes démo sur Connexion** : Les formulaires complets Connexion / Inscription / Mot de passe oublié sont introduits dans un layout dédié, tout en conservant un bloc discret d'accès rapide aux comptes de démonstration (Visiteur, Membre, Gérant, Admin) directement sur la page Connexion.
- **Accès aux pages Contact & À propos** : Les liens vers les pages institutionnelles sont placés en pied de l'Espace Public, dans la barre latérale desktop et dans la section Profil / Paramètres (afin de préserver la légèreté de la barre de navigation mobile à 5 onglets).
- **Édition structurée de la page À propos** : La sous-page Admin *Paramètres À propos* propose un formulaire structuré (titre, sous-titre, mission, valeurs éditables et chiffres clés) synchronisé en direct avec la page publique.
- **Anonymat total sur fiche publique** : Lorsqu'un contributeur active le mode anonyme sur une cagnotte publique, son identité et ses coordonnées sont masquées partout — sur le fil public, dans le grand livre et dans le suivi du responsable.
- **Persistance des données** : Suite à votre choix précédent, l'ensemble des comptes, contributions et contenus institutionnels (Contact / À propos) reste persisté localement dans le navigateur (`localStorage`) avec hydratation automatique des valeurs par défaut.

---

## 1. Vue d'Ensemble & Concept

- **Ce que cela apporte** : Round passe d'une navigation interne par état local à une véritable application web progressive (PWA) multi-routes avec URLs propres, métadonnées SEO dynamiques, transitions animées fluides et parcours complets d'authentification et de gestion de contenu institutionnel.
- **Public cible** : Membres mobiles en RDC (utilisant prioritairement leur numéro `+243` et Mobile Money), contributeurs publics souhaitant soutenir une cagnotte (avec ou sans anonymat), responsables de groupes et administrateurs de la plateforme.
- **Valeur clé** : Expérience proche d'une application native sur smartphone (installable sur l'écran d'accueil, fermeture tactile et via bouton Retour système, scroll fluide sous la barre de navigation, saisie téléphonique `+243` intuitive) associée à un back-office complet permettant de piloter le contenu public sans redéploiement.

---

## 2. Expérience Utilisateur & Design Visuel

### Parcours Utilisateurs Principaux
1. **Authentification (`EmptyLayout`)** :
   - Depuis l'Espace Public ou le Profil, l'utilisateur accède à `/login`, `/register` ou `/forgot-password` dans une mise en page épurée sans barre latérale ni navigation inférieure.
   - Par défaut, le mode **Téléphone** est actif avec le sélecteur d'indicatif positionné sur **+243 (RDC)** ; un sélecteur segmenté permet de basculer instantanément sur **E-mail**.
   - La récupération de mot de passe suit un flux en 2 étapes (saisie téléphone/e-mail → vérification du code simulé & définition du nouveau mot de passe).
   - Un tiroir/bloc discret en bas de `/login` permet toujours de basculer en un clic vers les profils de démonstration.
2. **Contribution Anonyme sur Cagnotte Publique** :
   - Dans la feuille de paiement Mobile Money d'une fiche publique, l'interrupteur **Contribution anonyme** est clairement mis en avant.
   - Lorsqu'il est activé, le nom est remplacé par *Contributeur anonyme* et le numéro/identifiant reste masqué aussi bien dans l'activité publique que dans le grand livre et les vues du responsable.
3. **Navigation, Transitions & Scroll Mobile** :
   - Chaque changement de route déclenche une transition fluide `fadeOut` / `fadeIn` rapide (~180 ms, propriétés composites `opacity` et léger glissement vertical, respectant `prefers-reduced-motion`).
   - Sur mobile, la zone de défilement et la barre de scroll s'étendent sur toute la hauteur de l'écran jusqu'en bas, passant proprement sous la barre de navigation inférieure translucide (`backdrop-blur`), avec une marge inférieure interne garantissant la lisibilité complète du dernier élément.
   - Toute route inexistante affiche une page **404** claire dans `EmptyLayout` avec retour immédiat vers l'accueil ou les cagnottes publiques.
4. **Pages Institutionnelles & Back-office Admin** :
   - `/about` présente l'identité, la mission, les chiffres clés et les valeurs de Round ; `/contact` affiche les canaux de support (e-mail, téléphone, WhatsApp, adresse, horaires) et un formulaire de prise de contact fonctionnel.
   - Dans `/admin`, un nouvel onglet **Paramètres** donne accès aux deux sous-pages dédiées **Paramètres Contact** (`/admin/settings/contact`) et **Paramètres À propos** (`/admin/settings/about`), dont chaque sauvegarde met à jour instantanément les pages publiques.

### Identité Visuelle & Ergonomie Mobile
- **Direction esthétique** : Continuité totale avec le style néobanque minimaliste sans bordures établi sur Round.
- **Palette & Tokens** : Fond neutre `#f2f3f5` (`--color-canvas`), cartes blanches pures `#ffffff` (`--color-surface`) sans bordures superflues, encre principale `#202020` (`--color-ink`), accent signature citron `#c9f158` (`--color-lime`).
- **Typographie** : `Space Grotesk` avec chiffres tabulaires (`tabular-nums`) sur tous les montants, indicatifs téléphoniques et indicateurs chiffrés.
- **Ergonomie tactile** : Zones de clic ≥ 44×44 px, marges mobiles compactes, hauteur cumulée des éléments fixes inférieure à 15 % du viewport mobile, et fermeture cohérente de tous les overlays (`BottomSheetModal` et nouveau `Dropdown`) par clic extérieur, touche `Échap` (desktop) et bouton système `Retour` (mobile).

---

## 3. Décisions Produit & Compromis Techniques

- **Routage déclaratif avec `react-router`** :
  - *Approche retenue* : `BrowserRouter` avec séparation nette entre deux layouts parents (`MainLayout` pour l'application principale et `EmptyLayout` pour Auth et `404`), plus gestion des redirections selon le rôle connecté.
  - *Pourquoi* : URLs partageables, historique navigateur natif compatible avec le bouton Retour mobile, et découplage propre des transitions de pages.
- **PWA complète avec `vite-plugin-pwa` et prompt d'installation intégré** :
  - *Approche retenue* : Génération automatique du Service Worker (Workbox, `autoUpdate`, activé aussi en mode dev), Web App Manifest complet (`standalone`, `short_name: "Round"`), icônes PNG conformes (`192x192`, `512x512`, icône `maskable` avec zone de sécurité et `apple-touch-icon` `180x180`), bouton d'installation intégré dans l'interface (avec guide iOS Safari) et bandeau discret hors-ligne.
  - *Pourquoi* : Assure une installabilité réelle sur Android/Chrome et iOS Safari ainsi que la disponibilité hors-ligne des écrans consultés.
- **SEO dynamique côté client** :
  - *Approche retenue* : Hook centralisé de métadonnées exécuté sur chaque route mettant à jour `<title>`, `<meta name="description">`, les balises OpenGraph (`og:title`, `og:description`, `og:url`), Twitter Card, l'URL canonique et les données structurées Schema.org (`WebApplication`).
  - *Pourquoi* : Solution légère, sans dépendance lourde incompatible React 19, garantissant un titre et des métadonnées exacts à chaque navigation.
- **Pile globale de fermeture partagée (Modales & Dropdowns)** :
  - *Approche retenue* : Réutilisation et extension du gestionnaire de pile d'overlays (`Escape` + `popstate` + clic extérieur) pour le nouveau composant `Dropdown`, afin que le bouton Retour sur mobile ferme la liste déroulante ouverte sans quitter la page courante.
  - *Pourquoi* : Comportement natif homogène entre listes déroulantes, sélecteur d'indicatif téléphonique et bottom sheets, sans conflit d'historique.

---

## 4. Architecture Technique & Stratégie de Données

### Diagramme d'Architecture & Hiérarchie des Layouts

```
┌─────────────────────────────────────────────────────────────────────────┐
│                       RoundProvider (État + LocalStorage)               │
│   Users · Groups · Sheets · Contributions · Wallets · Ledger · SiteCMS  │
└────────────────────────────────────┬────────────────────────────────────┘
                                     │
┌────────────────────────────────────▼────────────────────────────────────┐
│                    BrowserRouter + Transitions FadeIn/Out               │
│                         + Hook SEO Dynamique (<head>)                   │
│                         + PWAInstallButton & OfflineIndicator           │
├────────────────────────────────────┬────────────────────────────────────┤
│            MainLayout              │            EmptyLayout             │
│  ┌──────────────┬───────────────┐  │   En-tête minimaliste (Logo R.)    │
│  │ Desktop      │ Scroll Mobile │  │   Carte centrée sans sidebar       │
│  │ Sidebar      │ sous BottomNav│  │                                    │
│  └──────────────┴───────────────┘  │   Routes :                         │
│                                    │   • /login (Tél +243 / E-mail)     │
│  Routes :                          │   • /register                      │
│  • / & /public (Cagnottes + Footer)│   • /forgot-password (2 étapes)    │
│  • /member (/groups, /activity,    │   • * (Page 404 Not Found)         │
│             /profile)              │                                    │
│  • /manager                        │                                    │
│  • /admin                          │                                    │
│    └─ /admin/settings/contact      │                                    │
│    └─ /admin/settings/about        │                                    │
│  • /contact & /about               │                                    │
└────────────────────────────────────┴────────────────────────────────────┘
                                     │
┌────────────────────────────────────▼────────────────────────────────────┐
│               Composants Globaux & Pile d'Overlays                      │
│  Dropdown (Esc + Back + Outside) ──► PhoneInput (+243 par défaut)       │
│  BottomSheetModal (Swipe + Esc + Back) ──► MobileMoneySheet (Anonyme)   │
└─────────────────────────────────────────────────────────────────────────┘
```

### Modèle de Données & État
- **Utilisateurs & Authentification** : Ajout optionnel du mot de passe simulé par compte dans l'état persisté, plus actions `loginWithCredentials` (téléphone normalisé ou e-mail), `registerMember`, `resetPassword` et `logout`.
- **Contenu Institutionnel (`siteSettings`)** :
  - `contact` : titre, introduction, e-mail de support, téléphone principal (`+243`), numéro WhatsApp, adresse physique, horaires d'ouverture et délai moyen de réponse.
  - `about` : titre principal, sous-titre, texte de mission, liste structurée de valeurs (`id`, `title`, `description`) et liste de chiffres clés (`id`, `value`, `label`).
- **Messages de Contact** : Enregistrement local des messages soumis depuis `/contact` avec accusé de réception immédiat.
- **Contributions Anonymes** : Lorsque `isAnonymous` est vrai sur une fiche publique, `contributorName` est forcé à `"Contributeur anonyme"`, `userId` n'est pas exposé dans les listes publiques ni dans le suivi responsable, le numéro de téléphone affiché est masqué et l'écriture du Grand Livre mentionne uniquement un soutien anonyme.

### Cartographie des Composants & Interactions
- **`Dropdown`** : Bouton déclencheur avec état actif/focus, panneau animé (`motion/react`), navigation clavier (`ArrowUp`/`ArrowDown`/`Enter`/`Escape`), fermeture au clic extérieur et interception du bouton Retour mobile via la pile d'overlays partagée. Intégré dans `PhoneInput`, le sélecteur de rôle Admin et les filtres/formulaires nécessitant une liste déroulante.
- **`PhoneInput`** : Associe le `Dropdown` d'indicatifs pays (liste Afrique centrale/francophone + internationaux avec `+243` RDC par défaut, recherche rapide et drapeau/code ISO) à un champ numérique propre retournant un numéro normalisé compatible avec la détection automatique d'opérateur Mobile Money RDC.
- **Pages Auth (`/login`, `/register`, `/forgot-password`)** : Validation des champs en français, bascule Téléphone / E-mail, affichage/masquage du mot de passe, gestion d'erreurs explicites (compte introuvable, compte suspendu, doublon téléphone/e-mail) et redirection automatique post-connexion.
- **Admin Paramètres (`/admin/settings/contact` & `/admin/settings/about`)** : Navigation par sous-onglets dans la section Paramètres de l'Administration, formulaires contrôlés avec ajout/suppression dynamique de valeurs et chiffres clés pour *À propos*, bouton d'enregistrement avec notification de confirmation et bouton de prévisualisation directe vers la page publique correspondante.
