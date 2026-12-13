# Plan d'Implémentation — Refonte Architecturale Complète de Round

## Objectif

Remanier intégralement l'architecture logique, backend (Zenbase) et frontend (React / TypeScript / PWA) de **Round** sur la base de [new_arch.md](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/new_arch.md), en réorganisant `src/pages/` en **4 répertoires strictement indépendants** (aucune page partagée entre espaces) et en basculant d'un rôle global `manager` vers une **gouvernance centralisée par le `super_admin`** associée à un **rôle contextuel `group_admin` par groupe**.

```mermaid
flowchart TB
    subgraph ROLES["Hiérarchie des Rôles"]
        SA["super_admin (Rôle global)\nHérite de Membre + Gouvernance Plateforme"]
        M["member (Rôle global par défaut)\nEspace Membre"]
        GA["group_admin (Rôle contextuel dans group_members)\nUn membre peut administrer N groupes"]
        M -. "assigné par super_admin sur 1..N groupes" .-> GA
        SA -. "peut aussi s'auto-assigner" .-> GA
    end

    subgraph LAYOUTS["4 Espaces & Layouts Indépendants (0 page partagée)"]
        L1["PublicLayout\nsrc/pages/public/*\n/public · /about · /contact"]
        L2["MemberLayout\nsrc/pages/member/*\n/member · /member/groups · /member/groups/:id\n/member/cagnottes · /member/activity\n/member/notifications · /member/profile"]
        L3["GroupAdminLayout\nsrc/pages/group-admin/*\n/group-admin · /group-admin/groups/:id\n/group-admin/sheets · /group-admin/withdrawals"]
        L4["SuperAdminLayout\nsrc/pages/admin/*\n/admin · /admin/groups · /admin/moderation\n/admin/withdrawals · /admin/users · /admin/support"]
    end

    M --> L2
    GA --> L3
    SA --> L4
    SA --> L2
```

---

## Points nécessitant votre validation

> [!IMPORTANT]
> **1. Migration des comptes & données existants sur Zenbase (sans perte)**
>
> - **Nadia Mbuyi** (`role: "admin"`) sera migrée vers `role: "super_admin"` (global) et conservera `role: "group_admin"` sur son groupe `FreeDev`.
> - **Patrick Kalala** (`role: "manager"`) sera migré vers `role: "member"` (global) et recevra `role: "group_admin"` sur son groupe `FreeDev Academy` dans `group_members`.
> - **Grace Mukendi** et **Princei Eugene** restent `role: "member"` (global).
> - La fiche existante (`hallo`) possède déjà un `group_id` valide et reste intacte.

> [!IMPORTANT]
> **2. Suppression des anciens répertoires partagés**
>
> - Les fichiers de `src/spaces/` (`AdminSpace.tsx`, `ManagerSpace.tsx`, `MemberSpace.tsx`, `PublicSpace.tsx`) et les anciens layouts/pages partagés (`AdminManagerLayout.tsx`, `MainLayout.tsx`, `DesktopSidebar.tsx`, `ManagementCagnottesPage.tsx`, `AdminAboutSettingsPage.tsx`, `AdminContactSettingsPage.tsx`) seront remplacés par les **4 répertoires dédiés dans `src/pages/`** et **4 layouts dédiés** (`PublicLayout`, `MemberLayout`, `GroupAdminLayout`, `SuperAdminLayout`) + `AuthLayout`.

> [!WARNING]
> **3. Règles de rupture métier par rapport à la version précédente**
>
> - **Fiches publiques rattachées à un groupe (`group_id` obligatoire)** : plus aucune fiche orpheline ; toute fiche publique est créée par un `group_admin` au sein d'un groupe dont il a l'autorité, démarre en `pending_approval`, et affiche le **nom du groupe porteur** sur la vitrine publique après approbation par le `super_admin`.
> - **Suppression de groupe exclusivement `super_admin`** : conformément à `new_arch.md` (_« Créé et supprimé uniquement par le `super_admin`. Modifiable par son `group_admin`. »_), seul le `super_admin` peut créer un groupe, assigner/changer son `group_admin` et supprimer un groupe.
> - **Décaissements en 5 statuts persistés sur Zenbase** : `pending` → `processing` (verrouille l'annulation du `group_admin` et gèle le solde) → `completed`, avec issues `cancelled` (par le `group_admin` tant que `pending`) et `rejected` (par le `super_admin` avec motif).

## Questions ouvertes à confirmer avant exécution

1. **Un seul `group_admin` par groupe ou plusieurs simultanément ?**
   - Proposition retenue (fidèle à `new_arch.md`) : **1 administrateur principal (`group_admin`) par groupe**, que le `super_admin` peut désigner à la création et **réassigner/changer** à tout moment depuis `/admin/groups` (un même utilisateur pouvant administrer $N$ groupes). Souhaitez-vous garder 1 administrateur par groupe ou permettre plusieurs co-administrateurs sur un même groupe ?
2. **Lien d'invitation partageable (`/join/:inviteCode`)** :
   - Proposition retenue : conserver `/join/:inviteCode` comme adhésion volontaire directe (`status = 'active'`, `role = 'member'`), tandis que l'ajout manuel d'un membre par le `group_admin` crée `status = 'invited'` + une **notification interactive** (_Accepter / Refuser_). Cela vous convient-il ?

---

## Changements Proposés

### 1. Backend Zenbase (Collections, Schémas, RLS & Web Functions JS)

#### Collections Zenbase existantes à faire évoluer

- **`profiles`** (`update_collection_schema`) :
  - `role` : valeurs globales réduites à `'super_admin' | 'member'` (défaut `'member'`).
  - Migration des enregistrements existants (`admin` → `super_admin`, `manager` → `member`).
- **`groups`** (`update_collection_schema`) :
  - Ajout de `created_by` (UUID du `super_admin` créateur) et `deleted_at` (optionnel, chaîne vide par défaut).
  - Conservation de `owner_id` (UUID du `group_admin` courant, toujours synchronisé avec `group_members`), `name`, `description` (facultatif à la création), `theme`, `logo_url`, `logo_file_id`, `invite_code`.
- **`group_members`** (`update_collection_schema`) :
  - Ajout du champ obligatoire **`role`** (`'group_admin' | 'member'`, défaut `'member'`).
  - Migration des 3 enregistrements existants pour renseigner `role: 'group_admin'` sur les responsables actuels et `role: 'member'` sur les invités/membres.
- **`contribution_sheets`** (`update_collection_schema`) :
  - Passage de `group_id` à **`required: true`** (toute fiche privée ou publique appartient obligatoirement à un groupe).
  - Ajout de `group_name` (string, nom dénormalisé du groupe porteur, synchronisé lors des renommages de groupe) afin que les visiteurs non connectés sur `/public` voient immédiatement le nom du groupe porteur sans exposer la collection `groups` en lecture publique.

#### Nouvelles collections Zenbase (`create_collection`, schéma strict + RLS verrouillé en écriture directe)

- **`withdrawal_requests`** :
  - Champs : `group_id` (req), `sheet_id` (opt), `requested_by` (req), `amount` (req number), `currency` (req `'USD'|'CDF'`), `destination_phone` (req), `operator` (req), `status` (req `'pending'|'processing'|'completed'|'cancelled'|'rejected'`), `processed_by` (opt), `processed_at` (opt), `completed_at` (opt), `cancelled_at` (opt), `rejection_reason` (opt).
  - RLS : `list`/`get`: `auth != null`, `create`/`update`/`delete`: `false` (mutations 100 % contrôlées côté serveur via `round-domain-ops`).
- **`notifications`** :
  - Champs : `user_id` (req), `type` (req `'group_invite'|'group_admin_assigned'|'sheet_approved'|'sheet_rejected'|'withdrawal_update'`), `title` (req), `message` (req), `group_id` (opt), `invite_id` (opt), `sheet_id` (opt), `withdrawal_id` (opt), `read_at` (opt).
  - RLS : `list`/`get`: `auth != null && doc.user_id == auth.id`, `create`/`update`/`delete`: `false` (mutations contrôlées côté serveur via `round-domain-ops`).

#### Web Functions JS (`upsert_function`, `runtime: "js"`)

- **`admin-manage-user`** :
  - `ALLOWED_ROLES = ['member', 'super_admin']`.
  - Vérification stricte `callerProfile.role === 'super_admin'`.
- **`round-domain-ops`** :
  - Helpers contextuels : `isSuperAdmin(caller)` et `isGroupAdminOf(groupId, callerId)` (vérifie `group_members` avec `role === 'group_admin' && status === 'active'`).
  - **Groupes** :
    - `create_group` (`super_admin` seul) : crée `groups` (`created_by`, `owner_id`, `invite_code`), crée `group_members` (`role: 'group_admin'`, `status: 'active'`), crée une notification `'group_admin_assigned'` et diffuse via Realtime.
    - `assign_group_admin` (`super_admin` seul) : change le `group_admin` d'un groupe existant (rétrograde l'ancien en `role: 'member'`, promeut ou crée le nouveau en `role: 'group_admin'`, met à jour `groups.owner_id`, envoie une notification).
    - `delete_group` (`super_admin` seul) : bloque si fiche `active` ou retrait `pending`/`processing`, sinon supprime le groupe et ses adhésions.
    - `update_group` (`group_admin` du groupe uniquement) : modifie `name`, `description`, `logo_url`, `logo_file_id`, `theme` et synchronise `group_name` sur les fiches du groupe si le nom change.
  - **Adhésions & Invitations** :
    - `invite_member` (`group_admin` du groupe uniquement) : crée `group_members` (`role: 'member'`, `status: 'invited'`) + enregistre une notification interactive (`type: 'group_invite'`, `invite_id`) + broadcast Realtime.
    - `respond_invitation` (membre invité) : met à jour `group_members.status` (`active` ou `declined`) et marque la notification associée comme lue (`read_at`).
    - `cancel_invitation` / `remove_member` / `ensure_invite_code` (`group_admin` du groupe uniquement).
    - `join_group_by_invite` / `leave_group` (membre, bloqué si `group_admin` du groupe).
  - **Fiches de cotisation** :
    - `create_sheet` (`group_admin` du groupe ciblé uniquement) : exige un `group_id` valide dont l'appelant est `group_admin` pour **privé ET public**. Enregistre `group_name`. Privée → `active` (ou `draft`), Publique → `pending_approval` (ou `draft`) avec notification aux `super_admin`.
    - `update_sheet` / `publish_sheet` / `close_sheet` / `delete_sheet` (`group_admin` du groupe).
    - `moderate_sheet` (`super_admin` seul) : approuve (`active`) ou rejette (`rejected` + motif) et crée une notification (`sheet_approved` / `sheet_rejected`) pour le `group_admin`.
  - **Décaissements (machine à états 5 statuts)** :
    - `request_withdrawal` (`group_admin` du groupe) : crée en statut `'pending'`, notifie le(s) `super_admin`.
    - `cancel_withdrawal` (`requested_by` uniquement) : autorisé **strictement si `status === 'pending'`** → passe en `'cancelled'`, sinon `409 Conflict`.
    - `start_withdrawal_processing` (`super_admin` seul, depuis `'pending'`) : passe en `'processing'`, enregistre `processed_by`/`processed_at`, notifie le `group_admin`.
    - `complete_withdrawal` (`super_admin` seul, depuis `'processing'`) : passe en `'completed'`, enregistre `completed_at`, notifie le `group_admin`.
    - `reject_withdrawal` (`super_admin` seul, depuis `'pending'` ou `'processing'`, motif obligatoire) : passe en `'rejected'`, notifie le `group_admin`.
  - **Notifications** :
    - `mark_notification_read` / `mark_all_notifications_read` (utilisateur destinataire).

---

### 2. Modèle TypeScript, Services & État (`src/types/`, `src/lib/`, `src/services/`, `src/context/`)

#### [MODIFY] [round.ts](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/src/types/round.ts)

- `UserRole = 'super_admin' | 'member'`
- `GroupRole = 'group_admin' | 'member'`
- `Group` : ajout de `createdBy?: string`
- `GroupMember` : ajout de `role: GroupRole`
- `ContributionSheet` : `groupId: string` (non-null obligatoire) + `groupName?: string`
- `WithdrawalStatus = 'pending' | 'processing' | 'completed' | 'cancelled' | 'rejected'`
- `WithdrawalRequest` : ajout de `groupId: string`, `sheetId: string | null`, `processedBy: string | null`, `processedAt: string | null`, `completedAt: string | null`, `cancelledAt: string | null`
- Nouveau type `AppNotification` (`id`, `userId`, `type`, `title`, `message`, `groupId?`, `inviteId?`, `sheetId?`, `withdrawalId?`, `readAt: string | null`, `createdAt`)
- `RoundState` : ajout de `notifications: AppNotification[]`

#### [MODIFY] [zenbase.ts](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/src/lib/zenbase.ts)

- Mise à jour des interfaces `ZenbaseProfileDocument`, `ZenbaseGroupDocument`, `ZenbaseGroupMemberDocument`, `ZenbaseContributionSheetDocument`.
- Ajout de `ZenbaseWithdrawalRequestDocument` et `ZenbaseNotificationDocument`.

#### [MODIFY] [userAuthService.ts](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/src/services/userAuthService.ts)

- Normalisation des rôles globaux (`'super_admin' | 'member'`, avec repli sécurisé si l'ancien cache IndexedDB contenait `'admin'` → `'super_admin'` ou `'manager'` → `'member'`).

#### [MODIFY] [domainService.ts](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/src/services/domainService.ts)

- `fetchDomainCollections` charge désormais en parallèle `groups`, `group_members`, `contribution_sheets`, `withdrawal_requests` et `notifications`.
- Nouveaux wrappers : `assignGroupAdminInZenbase`, `requestWithdrawalInZenbase`, `cancelWithdrawalInZenbase`, `startWithdrawalProcessingInZenbase`, `completeWithdrawalInZenbase`, `rejectWithdrawalInZenbase`, `markNotificationReadInZenbase`, `markAllNotificationsReadInZenbase`.
- Abonnement Realtime élargi aux événements `group_invite`, `group_admin_assigned`, `sheet_moderation`, `withdrawal_update`.

#### [MODIFY] [RoundContext.tsx](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/src/context/RoundContext.tsx)

- Exposition des helpers contextuels :
  - `isSuperAdmin: boolean`
  - `managedGroups: Group[]` (groupes où `group_members` a `userId === currentUser.id && role === 'group_admin' && status === 'active'`)
  - `isGroupAdmin: boolean` (`managedGroups.length > 0`)
  - `isGroupAdminOf(groupId: string): boolean`
  - `unreadNotificationsCount: number`
- Intégration de toutes les actions Zenbase (`assignGroupAdmin`, cycle retrait 5 statuts, notifications) avec mise à jour optimiste/synchronisée du Grand Livre (`ledger`) et des portefeuilles (`wallets`) lors du passage à `completed` et du gel des montants en `pending` + `processing`.

---

### 3. Layouts Strictement Séparés (`src/layouts/`)

| Layout               | Fichier                                                                                              | Espace couvert & Navigation                                                                                                                                                                                                                                                                                                                                                                                                   |
| :------------------- | :--------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **PublicLayout**     | [MODIFY] [PublicLayout.tsx](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/src/layouts/PublicLayout.tsx) | Barre supérieure (App Bar, sans Sidebar) : Cagnottes (`/public`), À propos (`/about`), Contact (`/contact`), bouton Connexion / Mon espace.                                                                                                                                                                                                                                                                                   |
| **MemberLayout**     | [MODIFY] [MemberLayout.tsx](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/src/layouts/MemberLayout.tsx) | Sidebar Espace Membre : Accueil (`/member`), Mes groupes (`/member/groups`), Cagnottes publiques (`/member/cagnottes`), Transactions (`/member/activity`), Notifications (`/member/notifications` + badge), Profil (`/member/profile`). Bouton contextuel **« Gestion de mes groupes »** (`/group-admin`) affiché _uniquement si `isGroupAdmin`_, et bouton **« Administration »** (`/admin`) _uniquement si `isSuperAdmin`_. |
| **GroupAdminLayout** | [NEW] `src/layouts/GroupAdminLayout.tsx`                                                             | Sidebar dédiée Administrateur de Groupe : Mes groupes gérés (`/group-admin`), Fiches & Collectes (`/group-admin/sheets`), Trésorerie & Retraits (`/group-admin/withdrawals`), retour rapide vers Espace Membre (`/member`) et Administration (`/admin` si `super_admin`). Garde d'accès `isGroupAdmin`.                                                                                                                       |
| **SuperAdminLayout** | [NEW] `src/layouts/SuperAdminLayout.tsx`                                                             | Sidebar dédiée `super_admin` : Tableau de bord & Ledger (`/admin`), Groupes (`/admin/groups`), Modération fiches (`/admin/moderation` + badge), Décaissements (`/admin/withdrawals` + badge), Utilisateurs (`/admin/users`), Support / Contact (`/admin/support`), retour rapide vers Espace Membre (`/member`) et Gestion de mes groupes (`/group-admin` si `isGroupAdmin`). Garde d'accès `isSuperAdmin`.                   |
| **AuthLayout**       | [NEW] `src/layouts/AuthLayout.tsx` (remplace `EmptyLayout.tsx`)                                      | Écrans autonomes sans sidebar ni header (`/login`, `/register`, `/forgot-password`, `/join/:inviteCode`, `404`).                                                                                                                                                                                                                                                                                                              |

#### [DELETE] Layouts & composants de navigation obsolètes

- `src/layouts/AdminManagerLayout.tsx`
- `src/layouts/MainLayout.tsx`
- `src/layouts/EmptyLayout.tsx`
- `src/components/DesktopSidebar.tsx`

---

### 4. Réorganisation complète de `src/pages/` (4 espaces étanches + `auth/`)

> Aucune page ne sera partagée entre les 4 espaces. Chaque espace possède son propre répertoire, ses routes dédiées et son garde d'accès.

#### A. `src/pages/public/` — Espace Public (sans connexion)

- **[NEW] `src/pages/public/PublicHomePage.tsx`** (`/public`) :
  - Affiche les **7 dernières cagnottes publiques actives** non expirées avec le **nom du groupe porteur**, la progression, et le bouton de contribution Mobile Money sans compte (anonyme ou nominatif).
- **[NEW] `src/pages/public/PublicAboutPage.tsx`** (`/about`) : page institutionnelle À propos.
- **[NEW] `src/pages/public/PublicContactPage.tsx`** (`/contact`) : coordonnées & formulaire de contact.

#### B. `src/pages/member/` — Espace Membre (tous les comptes connectés)

- **[NEW] `src/pages/member/MemberDashboardPage.tsx`** (`/member`) :
  - Synthèse personnelle, aperçu de mes groupes actifs, cotisations en attente, derniers paiements, invitations récentes, et cartes d'accès rapide contextuelles vers `/group-admin` (si `isGroupAdmin`) et `/admin` (si `isSuperAdmin`).
- **[NEW] `src/pages/member/MemberGroupsPage.tsx`** (`/member/groups`) :
  - Liste des groupes où `status === 'active'` (avec badge _Admin du groupe_ sur ceux qu'il administre) + invitations en attente (Accepter / Refuser). Clic sur un groupe → `/member/groups/:groupId`.
- **[NEW] `src/pages/member/MemberGroupDetailPage.tsx`** (`/member/groups/:groupId`) :
  - Page dédiée en entrant dans un groupe :
    - En-tête du groupe (logo, thème, description, administrateur du groupe).
    - **Bilan personnel du membre** : **« Ce que j'ai cotisé »** vs **« Ce qu'il me reste à cotiser »** (USD & CDF séparés).
    - **Fiches de cotisation du groupe** (statut Payé / À régler + bouton Cotiser).
    - **Liste des membres actifs du groupe**.
    - Bouton _Quitter ce groupe_ (si simple membre et aucune cotisation obligatoire impayée) ou lien rapide _Administrer ce groupe_ (si `group_admin` de ce groupe).
- **[NEW] `src/pages/member/MemberCagnottesPage.tsx`** (`/member/cagnottes`) :
  - Cagnottes publiques actives dans l'espace membre (avec nom du groupe porteur et filtre par devise/recherche).
- **[NEW] `src/pages/member/MemberActivityPage.tsx`** (`/member/activity`) :
  - Historique personnel des transactions groupées par jour + reçu certifié (`ReceiptModal`).
- **[NEW] `src/pages/member/MemberNotificationsPage.tsx`** (`/member/notifications`) :
  - **Centre de notifications interactif dédié** : invitations aux groupes avec boutons directs **Accepter / Refuser**, notifications d'attribution en tant qu'administrateur de groupe, approbations/rejets de fiches et mises à jour de décaissements, avec bouton _Tout marquer comme lu_.
- **[NEW] `src/pages/member/MemberProfilePage.tsx`** (`/member/profile`) :
  - Profil utilisateur complet (Zenbase + recadrage/compression avatar), paramètres de thème & confidentialité, bouton de déconnexion avec modale de confirmation.

#### C. `src/pages/group-admin/` — Espace Administrateur de Groupe (contextuel)

- **[NEW] `src/pages/group-admin/GroupAdminGroupsPage.tsx`** (`/group-admin`) :
  - Liste **uniquement** les groupes où l'utilisateur connecté possède `role === 'group_admin'`. Affiche KPIs rapides par groupe (membres actifs, fiches actives, solde collecté) et ouvre `/group-admin/groups/:groupId`.
- **[NEW] `src/pages/group-admin/GroupAdminDetailPage.tsx`** (`/group-admin/groups/:groupId`) :
  - Page complète d'administration d'un groupe précis (4 onglets internes) :
    1. **Cotisations & Suivi financier** : KPIs du groupe (Total collecté USD/CDF, solde net), fiches privées & publiques du groupe, bouton **Créer une fiche** (rattachée au groupe, privée immédiate ou publique en attente d'approbation `super_admin`), tableau détaillé **Qui a payé / Qui doit payer**.
    2. **Membres & Invitations** : recherche & invitation de membres inscrits (génère notification interactive), suivi des statuts (`active`, `invited`, `declined`), annulation / retrait, lien partageable `/join/:inviteCode`.
    3. **Paramètres du groupe** : édition du **nom**, de la **description**, du **logo** (compressé WebP) et du **style** (`Lime` / `Obsidian`).
    4. **Retraits du groupe** : demandes de retrait rattachées à ce groupe, bouton _Demander un retrait_, suivi du statut (`pending` → `processing` → `completed`), bouton **Annuler la demande** visible **uniquement tant que `status === 'pending'`** (verrouillé dès `processing`).
- **[NEW] `src/pages/group-admin/GroupAdminSheetsPage.tsx`** (`/group-admin/sheets`) :
  - Vue consolidée de toutes les fiches créées sur les groupes administrés (filtres par groupe, visibilité, statut) + édition, publication, clôture, suivi des paiements et création rapide (sélection du groupe via `Dropdown`).
- **[NEW] `src/pages/group-admin/GroupAdminWithdrawalsPage.tsx`** (`/group-admin/withdrawals`) :
  - Vue consolidée de la trésorerie et des décaissements de tous mes groupes administrés (portefeuilles par fiche/groupe, demande de retrait, historique complet avec annulation autorisée uniquement si `pending`, écritures du Grand Livre de mes groupes).

#### D. `src/pages/admin/` — Espace Administrateur Plateforme (`super_admin`)

- **[NEW] `src/pages/admin/AdminDashboardPage.tsx`** (`/admin`) :
  - KPIs globaux plateforme (fiches à modérer, retraits à traiter, groupes, utilisateurs, volumes USD/CDF) + accès directs vers Modération, Décaissements et Groupes + consultation du **Grand Livre immuable (Ledger)**.
- **[NEW] `src/pages/admin/AdminGroupsPage.tsx`** (`/admin/groups`) :
  - Liste complète des groupes avec recherche.
  - Actions exclusives autorisées : **Créer un groupe** (nom + recherche/assignation du `group_admin`), **Changer l'administrateur du groupe** (`AssignGroupAdminModal` avec `Dropdown` recherchable des membres actifs), et **Supprimer un groupe** (avec `ConfirmModal`). Aucune édition de contenu interne ni gestion de membres.
- **[NEW] `src/pages/admin/AdminModerationPage.tsx`** (`/admin/moderation`) :
  - File dédiée aux **fiches publiques** soumises par les administrateurs de groupes (`status === 'pending_approval'`), affichant le **nom du groupe porteur**, le créateur, la photo, l'objectif, avec boutons **Approuver (Publier)** et **Rejeter (avec motif obligatoire)** + historique des fiches modérées.
- **[NEW] `src/pages/admin/AdminWithdrawalsPage.tsx`** (`/admin/withdrawals`) :
  - File dédiée aux **demandes de décaissement** en 3 colonnes / onglets de statut (`En attente`, `En cours de traitement`, `Terminées / Fermées`) :
    - Sur `pending` : **« Démarrer le traitement »** (passe en `processing`, gèle le solde et verrouille l'annulation du `group_admin`) ou **« Rejeter »** (motif obligatoire).
    - Sur `processing` : **« Valider le décaissement »** (passe en `completed` et inscrit le débit définitif au Grand Livre) ou **« Rejeter »** (motif obligatoire).
- **[NEW] `src/pages/admin/AdminUsersPage.tsx`** (`/admin/users`) :
  - Liste paginée (25/page), attribution du rôle global (**`Membre`** ou **`Super Admin`** uniquement, plus de rôle global `Responsable`), affichage du nombre de groupes administrés en badge informatif, suspension/activation, réinitialisation du mot de passe.
- **[NEW] `src/pages/admin/AdminSupportPage.tsx`** (`/admin/support` et `/admin/support/about`) :
  - Gestion des informations Support/Contact, À propos et boîte de réception des messages.

#### E. `src/pages/auth/` — Authentification & Pages Système

- **[MOVE]** `LoginPage.tsx`, `RegisterPage.tsx`, `ForgotPasswordPage.tsx`, `JoinGroupPage.tsx`, `NotFoundPage.tsx` dans `src/pages/auth/`.

#### [DELETE] Anciens fichiers remplacés

- `src/spaces/AdminSpace.tsx`, `src/spaces/ManagerSpace.tsx`, `src/spaces/MemberSpace.tsx`, `src/spaces/PublicSpace.tsx`
- Anciennes pages à la racine de `src/pages/` (`AboutPage.tsx`, `ContactPage.tsx`, `AdminGroupsPage.tsx`, `AdminUsersPage.tsx`, `AdminSupportSettingsPage.tsx`, `AdminAboutSettingsPage.tsx`, `AdminContactSettingsPage.tsx`, `ManagementCagnottesPage.tsx`, `MemberCagnottesPage.tsx`, et les pages déplacées dans `src/pages/auth/`).

---

### 5. Composants UI & Routage (`src/components/`, `src/App.tsx`, `architecture-conceptuelle.md`)

- **[MODIFY] [App.tsx](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/src/App.tsx)** :
  - Routage propre organisé en 5 blocs de `<Route element={...}>` : `PublicLayout`, `MemberLayout`, `GroupAdminLayout`, `SuperAdminLayout`, `AuthLayout`, avec redirections de compatibilité (`/manager` → `/group-admin`, `/cagnottes` → `/member/cagnottes`).
- **[MODIFY] [ManagerModals.tsx](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/src/components/ManagerModals.tsx)** :
  - `CreateSheetModal` : sélection du groupe (`Dropdown`) **toujours affichée et obligatoire** que la fiche soit `private` ou `public` (pré-sélectionnable quand ouvert depuis `/group-admin/groups/:groupId`).
  - Ajout d'`AssignGroupAdminModal` pour permettre au `super_admin` de changer le `group_admin` d'un groupe existant sur `/admin/groups`.
- **[MODIFY] [AdminUserRow.tsx](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/src/components/AdminUserRow.tsx)** :
  - Options de rôle global mises à jour : `Membre` (`member`) et `Super Admin` (`super_admin`), plus badge indicatif du nombre de groupes administrés.
- **[MODIFY] [AdminModerationCard.tsx](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/src/components/AdminModerationCard.tsx)** & **[PublicSheetCard.tsx](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/src/components/PublicSheetCard.tsx)** :
  - Affichage du **nom du groupe porteur** sur chaque fiche publique (modération et vitrine publique).
  - Mise à jour de `PendingWithdrawalCard` pour supporter les 2 étapes (`Démarrer le traitement` sur `pending`, `Valider le décaissement` sur `processing`) + rejet.
- **[MODIFY] [MobileBottomNav.tsx](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/src/components/MobileBottomNav.tsx)** & **[MobileTopHeader.tsx](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/src/components/MobileTopHeader.tsx)** :
  - Navigation mobile adaptée aux nouveaux rôles (`isSuperAdmin`, `isGroupAdmin`) et aux routes `/group-admin`, `/admin`, `/member/notifications`.
- **[MODIFY] [architecture-conceptuelle.md](file:///D:/CODES/CCLOUD/OWNERS/ROUND/round/architecture-conceptuelle.md)** :
  - Mise à jour complète du document d'architecture avec la nouvelle structure en 4 espaces étanches, le modèle RBAC à 2 niveaux, les collections Zenbase (`withdrawal_requests`, `notifications`) et la machine à états des décaissements en 5 statuts.

---

## Plan de Vérification

### Vérifications Automatisées

1. Contrôle TypeScript strict :
   ```powershell
   npm run lint
   ```
2. Build de production + génération PWA Service Worker :
   ```powershell
   npm run build
   ```
3. Audit Zenbase MCP :
   - Lecture de `zenbase://app/security` : vérifier que **toutes les 6 collections** (`profiles`, `groups`, `group_members`, `contribution_sheets`, `withdrawal_requests`, `notifications`) sont en schéma strict avec RLS actif (`unprotected_collections: []`) et que toutes les Web Functions JS sont actives avec `0` erreur.
   - Vérification des enregistrements migrés via `query_records` sur `profiles`, `groups` et `group_members`.

### Vérification Manuelle (Scénarios E2E à valider)

1. **Espace Public (`/public`)** : sans connexion, vérifier que seules les fiches publiques actives (max 7) s'affichent avec le **nom du groupe porteur** et permettent une cotisation anonyme ou nominative.
2. **Espace Super Admin (`/admin`, `/admin/groups`, `/admin/moderation`, `/admin/withdrawals`, `/admin/users`)** :
   - Créer un groupe, assigner un membre comme `group_admin`, puis tester la réassignation et la suppression d'un groupe.
   - Vérifier que l'admin ne peut pas modifier les informations internes d'un groupe qu'il n'administre pas.
   - Approuver / rejeter une fiche publique rattachée à un groupe.
   - Traiter une demande de retrait : `pending` → `processing` (vérifier le verrouillage côté `group_admin`) → `completed` (vérifier l'écriture débit au Grand Livre).
3. **Espace Membre (`/member`, `/member/groups/:groupId`, `/member/notifications`)** :
   - Recevoir une invitation en temps réel dans `/member/notifications`, l'accepter, puis entrer dans le groupe pour vérifier la liste des membres, les fiches et le bilan _« Ce que j'ai cotisé » vs « Ce qu'il me reste à cotiser »_.
   - Vérifier que le bouton _« Gestion de mes groupes »_ n'apparaît **que** pour un utilisateur administrant au moins un groupe.
4. **Espace Administrateur de Groupe (`/group-admin`, `/group-admin/groups/:groupId`)** :
   - Modifier nom, description, logo et style du groupe ; inviter un membre ; créer une fiche privée (active immédiatement) et une fiche publique (en `pending_approval`) ; consulter _Qui a payé / Qui doit payer_ ; créer puis annuler une demande de retrait en `pending`, et vérifier que l'annulation est impossible dès `processing`.
