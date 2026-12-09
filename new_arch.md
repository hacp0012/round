## QUESTION

On va remanier encore un peu notre architecture, l'architecture de cette application. Vous allez m'aider à à les concevoir, les mettre en place. Donc, d'abord, on a des membres puis un admin, en sachant que un admin est un membre aussi. Puis euh l'admin euh il se connecte, il crée des groupes. Il peut seulement créer des groupes. Et quand il crée des groupes, il entre dans un groupe, il définit le responsable ou l'administrateur du groupe. L'administrateur du groupe est aussi doit aussi être un membre déjà enregistré sur la plateforme. Ou aussi, ça doit aussi ça peut aussi être lui-même l'administrateur qui est aussi l'administrateur d'un groupe donné, en sachant que un membre peut administrer plusieurs groupes. Donc, l'admin peut euh créer des groupes, il peut il a une liste de groupes, il peut supprimer un groupe. Alors, l'administrateur lui, l'administrateur du groupe, lui, il peut seulement il peut euh envoyer des invitations, il peut modifier les informations du groupe et aussi il peut créer des fiches de cotisation dans le groupe. Et aussi sur les fiches, il faut savoir que un fiche publique est avant tout un fiche qui appartient à un groupe. Et un fiche privée appartient aussi à un groupe, sauf que l'un peut être vu publiquement. Et l'administrateur a a le le droit de d'autoriser une fiche publique. Donc, quand on crée une fiche, il doit passer par l'autorisation de l'administrateur avant qu'il ne soit visible par par le monde public. Aussi, euh un membre simple, il peut euh voir les groupes dans lesquels il est, parce que un membre peut appartenir à plusieurs groupes. Et quand il entre dans un groupe, il peut voir les membres du groupe, il peut voir euh les fiches de cotisation, il peut voir euh ce que lui il a cotisé, ce que il doit cotiser. Il peut euh voir les notifications. Et parce que euh l'inclusion dans un groupe doit passer par l'autorisation, quand un administrateur ajoute un membre au groupe, ce membre doit accepter d'appartenir à ce groupe. Donc, il doit recevoir une notification qui lui demande d'accepter son appartenance au groupe donné. Et après, aussi l'administrateur du groupe, quand il entre dans un groupe, il peut voir les cotisations du groupe. Il peut voir qui n'a pas cotisé, qui doit cotiser, qu'est-ce que on a cotisé. Et il peut faire une demande de retrait car cette demande de retrait est envoyée à l'administrateur afin qu'il puisse valider le retrait car c'est l'administrateur qui gère les fonds. Euh l'administrateur du groupe peut aussi annuler sa demande de retrait si l'administrateur de la plateforme ne l'a pas encore mise en processus de traitement. Ou l'administrateur de la plateforme, il peut annuler une demande de décaissement. Mais quand il le reçoit, il peut indiquer qu'il a reçu et qu'il et que le décaissement est en processus. Une fois qu'il a fini, il valide que le décaissement est déjà pris dans son interface d'administrateur supérieur. Donc, l'admin, l'administrateur d'un groupe est aussi avant tout un membre. Donc, il peut aussi appartenir dans un groupe. Donc, il a aussi la même interface, mais euh une option s'ajoute qui lui indique qu'il peut entrer dans son espace d'administration de groupes. Alors là, il peut il peut administrer les groupes dont il a l'autorité. Tout comme les les membres simples, lui aussi il peut peut voir la liste des groupes dans lesquels il il appartient.

## REPONSE

Ce remaniement rend l'architecture beaucoup plus propre et cohérente. Tu passes d'un modèle où un rôle global "créateur" pouvait tout faire en roue libre à **une gouvernance centralisée par l'Administrateur Plateforme** et **une délégation contextuelle par groupe**.

La modification majeure sur le plan technique : **"Administrateur de groupe" n'est plus un rôle global sur l'utilisateur, mais un rôle contextuel (`role_in_group`) sur un groupe précis.** Un même utilisateur est `member` dans le Groupe A, et `group_admin` dans les Groupes B et C.

Voici la nouvelle architecture complète, recalibrée sur tes règles exactes.

---

## 1. Nouvelle Hiérarchie des Rôles (Globaux vs Contextuels)

### Niveau 1 : Rôle Global (Table `users`)

Il n'y a plus que **2 statuts globaux** pour tout utilisateur inscrit :

- **`member` (Défaut)** : Tout inscrit est un membre. Il accède à son espace membre et, _uniquement s'il administre au moins un groupe_, voit apparaître le bouton d'accès à son espace de gestion de groupes.
- **`super_admin` (Administrateur Plateforme)** : C'est aussi un `member` (il peut rejoindre des groupes et cotiser), mais il détient l'autorité suprême : création/suppression des groupes, nomination des administrateurs de groupe, validation des fiches publiques, et exécution des décaissements.

### Niveau 2 : Rôle par Groupe (Table `group_members`)

Chaque appartenance à un groupe définit le niveau d'autorité et l'état du consentement :

- **`role` dans le groupe :** `'group_admin'` | `'member'`
- **`status` d'adhésion :** `'invited'` (en attente de consentement) | `'active'` (membre confirmé) | `'declined'`

> **Règle d'assignation :** Quand le `super_admin` crée un groupe, il choisit un utilisateur inscrit (qui peut être lui-même ou n'importe quel membre) et l'assigne comme `group_admin`. Un membre peut être `group_admin` de $N$ groupes simultanément.

---

## 2. Les 3 Changements Structurants du Modèle Métier

### A. Toutes les Fiches appartiennent désormais à un Groupe

Plus aucune fiche n'est "orpheline". Qu'elle soit publique ou privée, `group_id` est **toujours obligatoire** (`NOT NULL`) :

- **Fiche Privée (`visibility = 'private'`) :** Visible et payable uniquement par les membres actifs (`status = 'active'`) de ce groupe. Publiée immédiatement par le `group_admin`.
- **Fiche Publique (`visibility = 'public'`) :** Rattachée à un groupe (et créditant la cagnotte de ce groupe), mais soumise à approbation :

1. Le `group_admin` la crée $\rightarrow$ statut `pending_approval`.
2. Le `super_admin` l'approuve $\rightarrow$ statut `active` (visible sur la vitrine publique, payable par tout visiteur ou membre).

### B. Le Cycle de Décaissement (Machine à États à 5 Statuts)

Le flux financier entre le `group_admin` et le `super_admin` (qui détient la trésorerie centrale) suit désormais un workflow strict avec verrouillage d'annulation :

1. **`pending` (Demandée)** : Le `group_admin` initie une demande de retrait sur une fiche (ou sur le solde du groupe).

- _Actions possibles :_ Le `group_admin` peut encore **annuler** (`cancelled_by_requester`), ou le `super_admin` peut **refuser/annuler** (`rejected`).

2. **`processing` (En cours de traitement)** : Le `super_admin` accuse réception et clique sur _"Démarrer le traitement"_.

- _Verrouillage :_ **Le `group_admin` ne peut plus annuler sa demande.** Le montant est gelé sur le solde du groupe.

3. **`completed` (Décaissée)** : Le `super_admin` a effectué le virement réel et clique sur _"Valider le décaissement"_. Le grand livre (`ledger_entries`) inscrit le débit définitif.
4. **`cancelled` / `rejected**` : La demande est fermée et le solde redevient disponible.

### C. Notification & Consentement d'Adhésion

Quand un `group_admin` invite un membre inscrit :

- Une entrée `group_members` est créée avec `status = 'invited'`.
- Une **notification interactive** est générée pour le membre invité (_"Vous avez été invité à rejoindre le groupe [Nom] par [Admin du groupe]"_).
- Tant que le membre n'a pas cliqué sur **Accepter** (`status = 'active'`), il ne voit ni les fiches privées, ni les autres membres du groupe, et aucune cotisation obligatoire ne lui est imputée.

---

## 3. Schéma de Base de Données Ajusté

| Table                     | Colonnes Clés & Contraintes                                                                                                                                                                                                              | Notes d'Architecture                                                                                          |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| **`users`**               | `id`, `name`, `email`, `phone`, `global_role` (`'super_admin'`, `'member'`)                                                                                                                                                              | Tout `super_admin` hérite nativement des écrans `member`.                                                     |
| **`groups`**              | `id`, `name`, `description`, `created_by` (`FK -> users`), `deleted_at`                                                                                                                                                                  | Créé et supprimé uniquement par le `super_admin`. Modifiable par son `group_admin`.                           |
| **`group_members`**       | `id`, `group_id`, `user_id`, `role` (`'group_admin'`, `'member'`), `status` (`'invited'`, `'active'`, `'declined'`)                                                                                                                      | Un index unique sur `(group_id, user_id)` empêche les doublons.                                               |
| **`contribution_sheets`** | `id`, `group_id` (**`NOT NULL`**), `created_by`, `visibility` (`'public'`, `'private'`), `status` (`'pending_approval'`, `'active'`, `'rejected'`, `'closed'`), `amount_type`, `fixed_amount`, `is_mandatory`, `expires_at`              | Toute fiche appartient à un groupe. Si `public`, `status` démarre à `pending_approval`.                       |
| **`withdrawal_requests`** | `id`, `group_id`, `sheet_id` (nullable), `requested_by`, `amount`, `currency`, `destination_account`, `status` (`'pending'`, `'processing'`, `'completed'`, `'cancelled'`, `'rejected'`), `processed_by`, `processed_at`, `completed_at` | L'annulation par `requested_by` est bloquée dès que `status != 'pending'`.                                    |
| **`notifications`**       | `id`, `user_id`, `type` (`'group_invite'`, `'sheet_approved'`, `'withdrawal_update'`), `payload` (JSON : `group_id`, `invite_id`), `read_at`                                                                                             | Permet d'afficher l'invitation avec boutons _Accepter / Refuser_ directement dans le centre de notifications. |

---

## 4. Cartographie des 4 Espaces Utilisateurs

L'interface s'adapte dynamiquement selon la session et les droits de l'utilisateur connecté :

1. **Espace Public (Sans connexion)**

- Affiche les fiches où `visibility = 'public'` et `status = 'active'` (non expirées), avec le nom du groupe porteur.
- Permet de cotiser directement (Mobile Money) sans compte.

2. **Espace Membre (Tous les utilisateurs connectés)**

- **Mes Groupes :** Liste des groupes où `status = 'active'` (qu'il y soit simple membre ou admin de groupe). En entrant dans un groupe : liste des membres, fiches du groupe, _"Ce que j'ai cotisé"_ vs _"Ce qu'il me reste à cotiser"_.
- **Centre de Notifications :** Alertes en temps réel et actions d'acceptation/refus d'invitations aux groupes.
- **Bouton contextuel :** Si `COUNT(group_members WHERE user_id = ME AND role = 'group_admin') > 0`, affichage du bouton _"Espace Gestion de mes Groupes"_.

3. **Espace Administrateur de Groupe (Contextuel)**

- Liste **uniquement** les groupes où l'utilisateur a `role = 'group_admin'`.
- **Dans un groupe :**
- Modifier les infos du groupe (nom, description, logo).
- Inviter des membres inscrits et suivre le statut des invitations.
- Créer des fiches privées (actives de suite) ou publiques (envoyées en validation).
- **Tableau de suivi financier :** Vue détaillée _Qui a payé / Qui doit payer / Total collecté_.
- **Décaissements :** Créer une demande de retrait, suivre son état (`pending` $\rightarrow$ `processing` $\rightarrow$ `completed`) et **annuler** tant qu'elle est en `pending`.

4. **Espace Administrateur Plateforme (`super_admin`)**

- **Gestion des Groupes :** Créer un groupe, désigner/changer son `group_admin` parmi les membres inscrits, supprimer un groupe.
- **Modération des Fiches Publiques :** Approuver ou rejeter les fiches publiques soumises par les administrateurs de groupes.
- **Trésorerie & Décaissements :** File des demandes de retrait $\rightarrow$ _Marquer en cours de traitement_ (`processing`) $\rightarrow$ _Confirmer le paiement effectué_ (`completed`) ou _Rejeter_.
