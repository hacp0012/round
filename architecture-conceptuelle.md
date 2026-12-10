# Architecture Conceptuelle — Plateforme Round (v2)

Ce document présente l'architecture conceptuelle complète de **Round**, plateforme de **cotisation participative et de cagnottes collectives** (distincte d'une tontine rotative). Il formalise la **séparation stricte en 4 espaces sans aucune page partagée** (plus les vues d'authentification), le **modèle RBAC à 2 niveaux (Global vs Contextuel)**, le **rattachement obligatoire de toute fiche à un groupe**, le **workflow de retrait en 5 statuts** persisté sur Zenbase, le **système de notifications interactives**, le moteur financier Mobile Money (RDC) et la persistance PWA *offline-first* sous IndexedDB.

---

## 1. Architecture conceptuelle globale

L'architecture sépare strictement :
1. **La présentation en 5 layouts dédiés et 4 espaces cloisonnés sous `src/pages/`** (aucune page partagée entre `public/`, `member/`, `group-admin/`, `admin/` et `auth/`).
2. **Le contrôle d'accès à 2 niveaux (Global vs Contextuel)** appliqué côté serveur par les **Zenbase JS Web Functions**.
3. **Le noyau métier garantissant les invariants** (1 seul administrateur principal par groupe, rattachement obligatoire `group_id` sur toutes les fiches, workflow de retrait à 5 statuts avec verrouillage d'annulation dès la prise en charge, notifications interactives).
4. **Le moteur financier adossé à un Grand Livre immuable** (*append-only*) prêt pour l'intégration serveur MaishaPay.

```mermaid
flowchart TB
    subgraph ACTORS["1. Acteurs et Modele RBAC a 2 Niveaux"]
        V["Visiteur - Non authentifie"]
        M["Membre - Role global member"]
        GA["Admin de Groupe - Role contextuel group_admin dans group_members"]
        SA["Super Admin - Role global super_admin"]
        V -. inscription .-> M
        M -. assigne par Super Admin sur 1 a N groupes .-> GA
        M -. gouvernance plateforme .-> SA
    end

    subgraph SPACES["2. 5 Layouts Dedies et Espaces Strictement Isoles"]
        AL["AuthLayout - src/pages/auth/ (/login /register /forgot-password /join/:inviteCode *)"]
        PL["PublicLayout - src/pages/public/ (/public /about /contact)"]
        ML["MemberLayout - src/pages/member/ (/member /member/groups /member/groups/:id /member/cagnottes /member/activity /member/notifications /member/profile)"]
        GAL["GroupAdminLayout - src/pages/group-admin/ (/group-admin /group-admin/groups/:id /group-admin/sheets /group-admin/withdrawals)"]
        SAL["SuperAdminLayout - src/pages/admin/ (/admin /admin/groups /admin/moderation /admin/withdrawals /admin/users /admin/support)"]
    end

    subgraph CORE["3. Noyau Metier et Zenbase Web Functions JS"]
        AUTH["auth-resolve-identifier et Zenbase Auth - Email ou Telephone +243"]
        USR["admin-manage-user - Roles super_admin|member, statuts, pagination 25/page, reset mot de passe"]
        DOM["round-domain-ops - Groupes, assignation group_admin, membres, fiches avec group_id obligatoire, retraits 5 statuts, notifications"]
        MED["Zenbase Storage et MediaService - Recadrage client, compression WebP, avatars, logos, photos"]
        RT["Zenbase Realtime - Notifications instantanees (invitations, retraits, moderation)"]
    end

    subgraph FIN["4. Moteur Financier et Conformite"]
        MM["PaymentGateway Adapter serveur - MaishaPay M-Pesa Airtel Orange USD et CDF separes"]
        WH["Pipeline Asynchrone - USSD Push, Webhook signe, Idempotence et Polling"]
        WAL["Portefeuilles par Fiche - SheetWallets Brut, Frais 2,5 pourcent, Net"]
        LED["Grand Livre Immuable - LedgerEntries Append-Only Credit et Debit"]
        WDR["Workflow Retrait 5 Statuts - pending -> processing (verrouille) -> completed | cancelled | rejected"]
    end

    subgraph CLIENT["5. Couche Client PWA Offline-First"]
        PWA["Service Worker et Manifest - vite-plugin-pwa"]
        THM["ThemeContext Parametres Compte - Clair #f2f3f5 / Sombre #111113"]
        IDB["IndexedDB - Stores session, round_state_v3, sync_queue"]
    end

    V --> PL
    V --> AL
    M --> ML
    GA --> ML
    GA --> GAL
    SA --> ML
    SA --> SAL

    PL & ML & GAL & SAL & AL --> AUTH
    SAL --> USR
    ML & GAL & SAL --> DOM
    ML & GAL --> MED
    DOM --> RT

    DOM --> MM
    MM --> WH
    WH --> WAL
    WAL --> LED
    GAL & SAL --> WDR
    WDR --> LED
    WDR --> MM

    ML -. exclusif /member/profile .-> THM
    THM --> PWA
    CORE & FIN --> IDB
```

---

## 2. Arborescence des espaces et routes (`src/pages/`)

Chaque espace dispose de son propre répertoire et de son propre composant Layout. **Aucune page n'est partagée entre espaces** ; seuls les composants atomiques UI (`src/components/`) sont mutualisés.

| Répertoire | Layout dédié | Routes | Accès |
| :--- | :--- | :--- | :--- |
| `src/pages/public/` | `PublicLayout` (App Bar supérieure, aucune sidebar) | `/public` (7 dernières cagnottes actives), `/about`, `/contact` | Ouvert à tous |
| `src/pages/auth/` | `AuthLayout` (conteneur plein écran centré) | `/login`, `/register`, `/forgot-password`, `/join/:inviteCode`, `*` | Ouvert / système |
| `src/pages/member/` | `MemberLayout` (Sidebar Membre + raccourcis contextuels vers Group Admin / Super Admin) | `/member`, `/member/groups`, `/member/groups/:groupId`, `/member/cagnottes`, `/member/activity`, `/member/notifications`, `/member/profile` | Tout utilisateur connecté |
| `src/pages/group-admin/` | `GroupAdminLayout` (Sidebar Admin de Groupe + switcher retour Membre) | `/group-admin`, `/group-admin/groups/:groupId`, `/group-admin/sheets`, `/group-admin/withdrawals` | Utilisateur `group_admin` d'au moins 1 groupe |
| `src/pages/admin/` | `SuperAdminLayout` (Sidebar Super Admin + switcher retour Membre) | `/admin`, `/admin/groups`, `/admin/moderation`, `/admin/withdrawals`, `/admin/users`, `/admin/support`, `/admin/support/about` | `profiles.role === 'super_admin'` uniquement |

---

## 3. Gouvernance des rôles (RBAC à 2 niveaux) et des groupes

### 3.1 Séparation Global vs Contextuel

- **Niveau Global (`profiles.role`)** : uniquement deux valeurs :
  - `super_admin` : gouvernance globale de la plateforme (création/suppression de groupes, assignation/réassignation d'un admin de groupe, modération des fiches publiques, validation/exécution des retraits, gestion des utilisateurs, support/contact).
  - `member` : rôle global de tout utilisateur inscrit.
- **Niveau Contextuel (`group_members.role`)** : attaché à un groupe précis :
  - `group_admin` : **un seul administrateur principal par groupe**, désigné lors de la création ou réassigné par le `super_admin`. Un même utilisateur peut être `group_admin` de plusieurs groupes simultanément.
  - `member` : membre standard du groupe (rejoint via invitation acceptée ou lien d'invitation volontaire `/join/:inviteCode`).

Il n'existe **plus de rôle global `manager`** : l'accès à l'espace `/group-admin` est calculé dynamiquement à partir de la présence d'au moins un groupe où `group.ownerId === currentUser.id` ou `group_members` contient `{ user_id: currentUser.id, role: 'group_admin', status: 'active' }`.

### 3.2 Création de groupe, assignation et délégation exclusive

Dans `/admin/groups`, le **Super Admin** crée le groupe (nom + choix de l'utilisateur assigné comme `group_admin`), peut réassigner l'admin principal d'un groupe existant ou supprimer le groupe. **Toutes les opérations de gestion courante** (modification du nom, description, logo, style `lime`/`dark`, invitations directes, lien partageable `/join/:inviteCode`, retrait d'un membre, création et gestion des fiches privées/publiques du groupe, demandes de retrait) appartiennent exclusivement au `group_admin` dans son espace `/group-admin`.

```mermaid
sequenceDiagram
    autonumber
    actor SA as Super Admin
    participant UI as /admin/groups
    participant Fn as Web Function round-domain-ops
    participant DB as Zenbase NoSQL (groups, group_members, notifications)
    participant RT as Zenbase Realtime
    actor GA as Admin de Groupe (group_admin)

    SA->>UI: Saisit le nom du groupe et choisit l utilisateur a assigner
    UI->>Fn: invoke("round-domain-ops", { action: "create_group", name, owner_id })
    Fn->>DB: Verifie caller.role === "super_admin" et profil cible actif
    Fn->>DB: Cree groups (owner_id = cible, created_by = SA, invite_code unique)
    Fn->>DB: Cree group_members (user_id = cible, role = "group_admin", status = "active")
    Fn->>DB: Cree notifications (type = "group_admin_assigned")
    Fn->>RT: Broadcast user-{owner_id} (notification temps reel)
    Fn-->>UI: Retourne { group, membership }

    Note over GA,DB: Gestion autonome dans /group-admin
    GA->>UI: Ouvre /group-admin/groups/:groupId
    GA->>Fn: update_group (nom, description, logo, theme) / invite_member / remove_member / create_sheet
    Fn->>DB: Verifie isGroupAdminOf(callerId, group_id) et synchronise group_name sur les fiches liees
```

### 3.3 Matrice des permissions

| Capacité fonctionnelle | Visiteur | Membre (`member`) | Admin de Groupe (`group_admin` contextuel) | Super Admin (`super_admin`) |
| :--- | :---: | :---: | :---: | :---: |
| Voir les 7 dernières cagnottes publiques (`/public`) et contribuer | Oui | Oui | Oui | Oui |
| Rejoindre un groupe via lien `/join/:inviteCode` ou accepter une invitation dans `/member/notifications` | Redirigé vers `/login` | Oui | Oui | Oui |
| Quitter un groupe (bloqué si cotisation obligatoire impayée ou s'il est `group_admin`) | Non | Oui | Non (doit d'abord être réassigné) | Oui (si simple membre) |
| **Créer / supprimer un groupe et assigner ou réassigner le `group_admin` (`/admin/groups`)** | Non | Non | Non | **Oui (exclusif)** |
| **Configurer son groupe** (nom, description, logo, thème `lime`/`dark`), inviter/retirer des membres, gérer le lien d'invitation | Non | Non | **Oui (sur ses groupes)** | Non (sauf s'il est aussi `group_admin` de ce groupe) |
| **Créer et gérer des fiches privées & soumettre des fiches publiques** (toujours rattachées à son groupe) | Non | Non | **Oui (sur ses groupes)** | Non (sauf s'il est `group_admin` d'un groupe) |
| **Demander un retrait** et l'annuler tant que `status === 'pending'` (`/group-admin/withdrawals`) | Non | Non | **Oui (sur ses fiches)** | Non |
| **Modérer les fiches publiques**, **traiter/valider/rejeter les retraits**, gérer les utilisateurs (pagination 25/page, rôles, reset mot de passe) et le Support | Non | Non | Non | **Oui (exclusif)** |

---

## 4. Modèle conceptuel de données (ERD — 9 collections Zenbase actives)

Les **9 collections Zenbase** (`profiles`, `groups`, `group_members`, `contribution_sheets`, `contributions`, `sheet_wallets`, `ledger_entries`, `withdrawal_requests`, `notifications`) sont toutes en **schéma strict** et **protégées par règles RLS** (`create/update/delete: false` côté client sur toutes les collections financières : l'intégralité des écritures financières passe exclusivement par la Web Function `maishapay-payments`).

- **Règle métier clé #1** : `contribution_sheets.group_id` est **obligatoire** pour toute fiche (privée comme publique). La dénormalisation `group_name` (maintenue à jour automatiquement lors d'un `update_group`) permet d'afficher le nom du groupe porteur sur `/public` tout en conservant `groups` strictement protégé par RLS (`auth != null`).

```mermaid
erDiagram
    PROFILES ||--o{ GROUPS : "administre (owner_id) ou cree (created_by)"
    PROFILES ||--o{ GROUP_MEMBERS : "est invite ou participe"
    GROUPS ||--o{ GROUP_MEMBERS : "regroupe"
    GROUPS ||--o{ CONTRIBUTION_SHEETS : "porte obligatoirement (privees et publiques)"
    PROFILES ||--o{ CONTRIBUTION_SHEETS : "cree (creator_id)"
    CONTRIBUTION_SHEETS ||--|| SHEET_WALLETS : "dispose d'un portefeuille"
    CONTRIBUTION_SHEETS ||--o{ CONTRIBUTIONS : "recoit"
    PROFILES ||--o{ CONTRIBUTIONS : "effectue (optionnel si visiteur)"
    CONTRIBUTION_SHEETS ||--o{ LEDGER_ENTRIES : "journalise"
    CONTRIBUTION_SHEETS ||--o{ WITHDRAWAL_REQUESTS : "fait l'objet de retraits"
    GROUPS ||--o{ WITHDRAWAL_REQUESTS : "rattache a"
    PROFILES ||--o{ WITHDRAWAL_REQUESTS : "demande (group_admin) ou traite (super_admin)"
    PROFILES ||--o{ NOTIFICATIONS : "recoit"

    PROFILES {
        uuid id PK
        uuid user_id UK "Reference Zenbase Auth"
        string auth_email UK
        string name
        string email
        string phone
        string phone_normalized
        string address
        string avatar_url
        string avatar_file_id
        boolean notif_invites
        boolean hide_amounts
        enum role "member | super_admin"
        enum status "active | suspended"
        datetime created_at
    }

    GROUPS {
        uuid id PK
        uuid owner_id FK "Unique group_admin principal"
        uuid created_by FK "Super Admin createur"
        string name
        text description
        enum theme "lime | dark"
        string logo_url
        string logo_file_id
        string invite_code UK "Lien /join/:inviteCode"
        datetime deleted_at
        datetime created_at
    }

    GROUP_MEMBERS {
        uuid id PK
        uuid group_id FK
        uuid user_id FK
        enum role "group_admin | member"
        uuid invited_by FK
        enum status "invited | active | declined | left"
        datetime invited_at
        datetime responded_at
    }

    CONTRIBUTION_SHEETS {
        uuid id PK
        uuid group_id FK "OBLIGATOIRE (privee ET publique)"
        string group_name "Denormalise et synchronise sur update_group"
        uuid creator_id FK
        string title
        text description
        enum visibility "private | public"
        boolean is_mandatory "false obligatoire si public"
        enum amount_type "fixed | flexible"
        decimal fixed_amount
        decimal target_amount
        enum currency "USD | CDF"
        enum status "draft | pending_approval | active | rejected | closed | expired"
        text rejection_reason
        uuid approved_by FK
        datetime approved_at
        datetime expires_at
        string image_url
        string image_file_id
    }

    WITHDRAWAL_REQUESTS {
        uuid id PK
        uuid group_id FK
        uuid sheet_id FK
        uuid requested_by FK
        decimal amount
        enum currency "USD | CDF"
        string destination_phone
        enum operator "mpesa | airtel | orange"
        enum status "pending | processing | completed | cancelled | rejected"
        uuid processed_by FK
        datetime processed_at
        datetime completed_at
        datetime cancelled_at
        text rejection_reason
        datetime created_at
    }

    NOTIFICATIONS {
        uuid id PK
        uuid user_id FK
        enum type "group_invitation | group_admin_assigned | sheet_approved | sheet_rejected | withdrawal_processing | withdrawal_completed | withdrawal_rejected | member_removed | general"
        string title
        text message
        uuid group_id FK
        uuid invite_id FK
        uuid sheet_id FK
        uuid withdrawal_id FK
        datetime read_at
        datetime created_at
    }

    CONTRIBUTIONS {
        uuid id PK
        uuid sheet_id FK
        uuid user_id FK "nullable pour visiteur"
        string contributor_name
        boolean is_anonymous "masquage total partout"
        decimal amount
        decimal fee_amount
        decimal net_amount
        enum currency "USD | CDF"
        enum operator "mpesa | airtel | orange"
        string tx_ref UK
        enum status "pending | completed | failed"
        datetime created_at
    }

    SHEET_WALLETS {
        uuid sheet_id PK_FK
        enum currency "USD | CDF"
        decimal gross_collected
        decimal fees_total
        decimal net_balance
        decimal total_withdrawn
        datetime updated_at
    }

    LEDGER_ENTRIES {
        uuid id PK
        uuid sheet_id FK
        enum entry_type "credit | debit"
        string reference_id
        decimal gross_amount
        decimal fee_amount
        decimal net_amount
        decimal balance_after
        enum currency "USD | CDF"
        datetime created_at "Append-only immuable"
    }
```

---

## 5. Machines à états métier

### 5.1 Adhésion à un groupe (`group_members.status`)

L'adhésion combine l'invitation ciblée (avec notification interactive Accepter / Refuser dans `/member/notifications`) et l'adhésion volontaire directe par lien partageable `/join/:inviteCode`. Un membre peut quitter le groupe (sauf cotisation obligatoire impayée ou s'il est `group_admin`), et le `group_admin` peut retirer un membre.

```mermaid
stateDiagram-v2
    [*] --> invited : Invitation directe par le group_admin\n(notification interactive creee)
    [*] --> active : Adhesion volontaire via /join/:inviteCode\nou assignation group_admin par Super Admin
    invited --> active : Membre accepte l invitation
    invited --> declined : Membre refuse l invitation
    active --> left : Membre quitte [bloque si cotisation obligatoire impayee]\nou retrait par le group_admin (notification)
    declined --> invited : Nouvelle invitation ulterieure
    left --> active : Readhesion via lien d invitation ou nouvelle invitation acceptee
```

### 5.2 Cycle de vie d'une fiche de cotisation (`contribution_sheets.status`)

Toute fiche appartient obligatoirement à un groupe (`group_id` requis). Les fiches **privées** sont activées immédiatement pour les membres actifs du groupe ; les fiches **publiques** passent obligatoirement par la modération `super_admin` et affichent publiquement le nom du groupe porteur.

```mermaid
stateDiagram-v2
    [*] --> draft : Creation par le group_admin (group_id obligatoire)

    draft --> active : Publication fiche PRIVEE\n(visible uniquement par membres actifs du groupe)

    draft --> pending_approval : Soumission fiche PUBLIQUE\n(group_id obligatoire, amount_type=flexible, is_mandatory=false)
    pending_approval --> active : Approbation Super Admin (notification envoyee)
    pending_approval --> rejected : Rejet Super Admin\n(rejection_reason obligatoire + notification)
    rejected --> pending_approval : Revision et resoumission par le group_admin

    active --> pending_approval : Edition post-approbation sur fiche PUBLIQUE\n(titre, description ou objectif modifie)

    active --> closed : Cloture manuelle par le group_admin
    active --> expired : Date limite (expires_at) depassee
    closed --> [*]
    expired --> [*]
```

### 5.3 Cycle de vie d'une demande de retrait (`withdrawal_requests.status` — 5 statuts)

Dès que le Super Admin passe une demande de `pending` à `processing` (**prise en charge**), le bouton **Annuler** du `group_admin` est verrouillé côté UI **et** rejeté côté serveur (`round-domain-ops`) pour empêcher toute course critique pendant le décaissement B2C.

```mermaid
stateDiagram-v2
    [*] --> pending : Demande soumise par le group_admin (montant <= net_balance)

    pending --> cancelled : Annulation par le group_admin\n(AUTORISEE uniquement tant que status == pending)
    pending --> processing : Prise en charge par le Super Admin\n(VERROUILLE l annulation + notification)
    pending --> rejected : Rejet par le Super Admin\n(rejection_reason obligatoire + notification)

    processing --> completed : Confirmation du virement Mobile Money\n(debit Grand Livre + notification)
    processing --> rejected : Echec / rejet apres verification\n(rejection_reason obligatoire + notification)

    cancelled --> [*]
    completed --> [*]
    rejected --> [*]
```

---

## 6. Flux financiers : MaishaPay Live (C2B Mobile Money, B2C Retraits & Phase 2 Carte Diaspora)

L'ensemble des intégrations **MaishaPay Live (`gatewayMode: 1`)** est isolé dans la **Zenbase JS Web Function `maishapay-payments`**. Les clés API (`MAISHAPAY_PUBLIC_KEY`, `MAISHAPAY_SECRET_KEY`, `MAISHAPAY_GATEWAY_MODE`, `MAISHAPAY_BEARER_TOKEN`, `MAISHAPAY_WEBHOOK_SECRET`, `MAISHAPAY_CARD_ENABLED`) sont lues exclusivement via `context.env` (variables d'environnement Zenbase) et **jamais exposées au client**.

- **Phase 1 (Active)** : Encaissement Mobile Money C2B (`M-Pesa`, `Airtel Money`, `Orange Money`) avec **frais passerelle & plateforme (2,5 %) ajoutés en sus à la charge du payeur** (`total_debite_USSD = cotisation + frais`, garantissant que **100 % du montant saisi ou demandé** crédite la fiche), polling automatique et vérification serveur idempotente (`verify_payment` / `webhook_callback`) + Décaissement B2C Live (`execute_b2c_payout`, réservé au `super_admin` après passage en `processing`).
- **Phase 2 (Préparée & prête à activer)** : Paiement par carte bancaire **Visa / Mastercard (3D Secure)** pour la diaspora (`init_card_payment` + route `/payment/callback`), activable sans redéploiement en positionnant `MAISHAPAY_CARD_ENABLED=true` dans Zenbase.

```mermaid
sequenceDiagram
    autonumber
    actor Payeur as Contributeur (Visiteur / Membre)
    participant App as Frontend Round (PWA)
    participant API as Zenbase Web Function (Paiements / Domain Ops)
    participant GW as Agregator MaishaPay (M-Pesa / Airtel / Orange)
    participant DB as Zenbase NoSQL & Grand Livre Immuable
    actor GA as Admin de Groupe
    actor SA as Super Admin

    rect rgb(242, 243, 245)
        Note over Payeur,DB: Phase A - Encaissement Mobile Money asynchrone (C2B)
        Payeur->>App: Saisit montant, telephone (+243) et option Anonyme
        App->>API: invoke payment-init (sheet_id, phone, amount, is_anonymous)
        API->>DB: Verifie fiche active et non expiree, cree contribution "pending" (tx_ref UUID)
        API->>GW: initiateCollection(phone, amount, currency, tx_ref) avec cles serveur
        GW-->>Payeur: Envoie USSD Push (M-Pesa / Airtel / Orange)
        Payeur-->>GW: Confirme avec code PIN Mobile Money

        alt Confirmation temps reel (Webhook signe)
            GW->>API: POST webhook MaishaPay (signature verifiee)
            API->>DB: Controle idempotence + Contribution "completed" + INSERT ledger_entries (credit)
            API-->>GW: HTTP 200 OK
        else Filet de securite (Polling)
            Payeur->>App: Clique "Verifier mon paiement"
            App->>API: invoke payment-verify (tx_ref)
            API->>GW: Interroge statut transaction
            API->>DB: Finalise transaction de maniere idempotente si confirmee
        end
        API-->>App: Recu certifie disponible (identite masquee si anonyme)
    end

    rect rgb(236, 250, 200)
        Note over GA,DB: Phase B - Circuit de decaissement en 5 statuts (B2C)
        GA->>App: Soumet demande de retrait (<= net_balance) sur /group-admin/withdrawals
        App->>API: invoke round-domain-ops { action: "request_withdrawal" }
        API->>DB: Cree withdrawal_requests (status: "pending")
        Note over GA,API: Annulable par GA uniquement tant que status === "pending"
        SA->>App: Clique "Prendre en charge" sur /admin/withdrawals
        App->>API: invoke round-domain-ops { action: "start_withdrawal_processing" }
        API->>DB: Passe status -> "processing" (annulation verrouillee) + notification GA
        SA->>API: Confirme virement B2C (MaishaPay) -> complete_withdrawal
        API->>GW: initiateDisbursement(phone, amount, currency, ref)
        GW-->>API: Transfert B2C confirme
        API->>DB: Passe status -> "completed" + INSERT ledger_entries (debit) + notification GA
    end
```

---

## 7. Règles d'or de sécurité, conformité & synchronisation PWA

### 7.1 Invariants de sécurité, RBAC & comptabilité

| Domaine | Règle d'or appliquée |
| :--- | :--- |
| **Cloisonnement strict des espaces** | 4 répertoires indépendants sous `src/pages/` (`public/`, `member/`, `group-admin/`, `admin/`) + `auth/`, servis par 5 layouts dédiés sans aucune page partagée. |
| **RBAC à 2 niveaux** | Rôle global `super_admin | member` (`profiles.role`) strictement séparé du rôle contextuel `group_admin | member` (`group_members.role`). 1 seul `group_admin` principal par groupe, assigné ou réassigné exclusivement par le `super_admin`. |
| **Rattachement obligatoire des fiches** | Toute fiche (privée ou publique) porte un `group_id` non nul et un `group_name` synchronisé automatiquement. La page publique `/public` affiche au maximum les **7 dernières cagnottes actives** avec le nom de leur groupe porteur. |
| **Verrouillage des retraits** | Un retrait ne peut être annulé par le `group_admin` que si `status === 'pending'`. Dès la prise en charge (`processing`), toute tentative d'annulation est bloquée côté client et côté serveur (`round-domain-ops`). |
| **Notifications interactives** | Persistées dans la collection `notifications` (RLS strict `doc.user_id == auth.id`) et diffusées en temps réel via Zenbase Realtime sur le canal `user-{userId}`. Les invitations de groupe proposent des actions directes **Accepter / Refuser** depuis `/member/notifications`. |
| **Sécurité Zenbase & secrets serveur** | 9/9 collections en schéma strict avec règles RLS actives (`unprotected_collections: []`). Aucune clé secrète (`zb_sec_...`, clés MaishaPay) dans le bundle frontend ; toutes les mutations privilégiées et paiements passent par les **Zenbase JS Web Functions** (`maishapay-payments`, `round-domain-ops`, `admin-manage-user`, `auth-resolve-identifier`). |
| **Anonymat & immuabilité comptable** | Si `is_anonymous === true`, l'identité du contributeur est masquée partout. `ledger_entries` est strictement *append-only* et les devises `USD` / `CDF` ne sont jamais fusionnées. |
| **Persistance Offline-First (IndexedDB)** | La session, l'état applicatif (`round_state_v3`) et la file `sync_queue` sont stockés dans **IndexedDB** (`src/lib/indexedDb.ts`), sans aucune donnée de démonstration. |

### 7.2 Gestion des thèmes & synchronisation système PWA

| Propriété | Mode Clair (`light`) | Mode Sombre (`dark`) |
| :--- | :--- | :--- |
| **Arrière-plan principal (`background`)** | `#f2f3f5` | `#111113` |
| **Surface des cartes** | `#ffffff` | `#1c1c1f` |
| **Balise `<meta name="theme-color">`** | `#f2f3f5` | `#111113` |
| **Barre iOS (`apple-mobile-web-app-status-bar-style`)** | `default` | `black-translucent` |
| **Portée du sélecteur de thème** | Exclusivement dans **Paramètres du compte** (`/member/profile` → `SettingsCard`) | Exclusivement dans **Paramètres du compte** (`/member/profile` → `SettingsCard`) |
| **Persistance** | `localStorage` (`round_theme_mode_v1`) + script anti-FOUC dans `index.html` | `localStorage` (`round_theme_mode_v1`) + script anti-FOUC dans `index.html` |
