import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Clock, ImagePlus, Send, Trash2, Wallet } from 'lucide-react';
import {
  uploadGroupLogoToZenbase,
  uploadSheetPhotoToZenbase,
} from '../services/mediaService';
import {
  AmountType,
  Contribution,
  ContributionSheet,
  Currency,
  Group,
  GroupMember,
  SheetVisibility,
  User,
} from '../types/round';
import {
  detectOperator,
  formatMoney,
  getOperatorMeta,
} from '../utils/format';
import { ActionButton } from './ActionButton';
import { Avatar } from './Avatar';
import { BottomSheetModal } from './BottomSheetModal';
import { Dropdown, DropdownOption } from './Dropdown';
import { PhoneInput } from './PhoneInput';
import { StatusBadge } from './StatusBadge';
import { ToggleSwitch } from './ToggleSwitch';

const ROLE_SHORT_LABELS: Record<User['role'], string> = {
  super_admin: 'Super Admin',
  member: 'Membre',
};

/* ==================== 1. CREATE GROUP MODAL (ADMIN ONLY) ==================== */
interface CreateGroupModalProps {
  open: boolean;
  eligibleManagers: User[];
  defaultOwnerId?: string;
  onClose: () => void;
  onSubmit: (data: {
    name: string;
    ownerId: string;
  }) => Promise<void> | void;
}

export const CreateGroupModal: React.FC<CreateGroupModalProps> = ({
  open,
  eligibleManagers,
  defaultOwnerId,
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState('');
  const [ownerId, setOwnerId] = useState(defaultOwnerId ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      const initialOwner =
        (defaultOwnerId &&
          eligibleManagers.some((u) => u.id === defaultOwnerId) &&
          defaultOwnerId) ||
        '';
      setOwnerId(initialOwner);
      setFormError(null);
    } else {
      setName('');
      setFormError(null);
    }
  }, [open, defaultOwnerId, eligibleManagers]);

  const managerOptions = useMemo<DropdownOption<string>[]>(
    () =>
      eligibleManagers.map((u) => ({
        value: u.id,
        label: u.name,
        description: u.email || u.phone,
        searchText: `${u.name} ${u.email} ${u.phone} ${ROLE_SHORT_LABELS[u.role]}`,
        trailing: ROLE_SHORT_LABELS[u.role],
        prefix: <Avatar name={u.name} src={u.avatarUrl} size="xs" />,
      })),
    [eligibleManagers]
  );

  const selectedOwner = useMemo(
    () => eligibleManagers.find((u) => u.id === ownerId),
    [eligibleManagers, ownerId]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!name.trim()) {
      setFormError('Le nom du groupe est obligatoire.');
      return;
    }
    if (!ownerId) {
      setFormError(
        'Veuillez sélectionner un utilisateur comme administrateur du groupe.'
      );
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        ownerId,
      });
      setName('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheetModal
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title="Créer un nouveau groupe"
      subtitle="Définissez le nom et assignez l’administrateur du groupe"
      maxWidthClass="sm:max-w-[440px]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3">
          <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
            Nom du groupe
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex. Club Entrepreneuriat Kinshasa"
            className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none mt-0.5"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#202020] dark:text-[#f5f5f7] block">
            Administrateur (responsable) du groupe
          </label>
          <Dropdown
            fullWidth
            searchable
            tone="canvas"
            value={ownerId}
            options={managerOptions}
            onChange={setOwnerId}
            ariaLabel="Rechercher et assigner l'administrateur du groupe"
            placeholder="Rechercher un utilisateur actif..."
            searchPlaceholder="Rechercher par nom, e-mail ou téléphone..."
          />
          {selectedOwner && (
            <p className="text-[11px] text-[#202020]/55 dark:text-[#f5f5f7]/60 px-1">
              {selectedOwner.name} sera désigné administrateur principal de ce
              groupe (rôle contextuel) et disposera des droits complets pour le
              configurer, inviter des membres et créer des fiches.
            </p>
          )}
        </div>

        {formError && (
          <p className="text-xs font-medium text-[#dc2626] dark:text-red-400 bg-[#fef2f2] dark:bg-red-500/15 rounded-[14px] px-3 py-2">
            {formError}
          </p>
        )}

        <ActionButton
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={submitting}
        >
          {submitting ? 'Création en cours...' : 'Créer et assigner'}
        </ActionButton>
      </form>
    </BottomSheetModal>
  );
};

/* ==================== 1A. ASSIGN / CHANGE GROUP ADMIN MODAL (SUPER ADMIN) ==================== */
interface AssignGroupAdminModalProps {
  group: Group | null;
  eligibleManagers: User[];
  onClose: () => void;
  onAssign: (ownerId: string) => Promise<void> | void;
}

export const AssignGroupAdminModal: React.FC<AssignGroupAdminModalProps> = ({
  group,
  eligibleManagers,
  onClose,
  onAssign,
}) => {
  const [ownerId, setOwnerId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (group) {
      setOwnerId(group.ownerId);
    }
  }, [group]);

  const managerOptions = useMemo<DropdownOption<string>[]>(
    () =>
      eligibleManagers.map((u) => ({
        value: u.id,
        label: u.name,
        description: u.email || u.phone,
        searchText: `${u.name} ${u.email} ${u.phone} ${ROLE_SHORT_LABELS[u.role]}`,
        trailing: ROLE_SHORT_LABELS[u.role],
        prefix: <Avatar name={u.name} src={u.avatarUrl} size="xs" />,
      })),
    [eligibleManagers]
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || !ownerId || saving) return;
    setSaving(true);
    try {
      await onAssign(ownerId);
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheetModal
      open={Boolean(group)}
      onClose={() => {
        if (!saving) onClose();
      }}
      title="Réassigner l’administrateur"
      subtitle={group ? `Groupe « ${group.name} »` : undefined}
      maxWidthClass="sm:max-w-[440px]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#202020] dark:text-[#f5f5f7] block">
            Nouvel administrateur principal du groupe
          </label>
          <Dropdown
            fullWidth
            searchable
            tone="canvas"
            value={ownerId}
            options={managerOptions}
            onChange={setOwnerId}
            ariaLabel="Choisir le nouvel administrateur du groupe"
            placeholder="Rechercher un utilisateur actif..."
            searchPlaceholder="Rechercher par nom, e-mail ou téléphone..."
          />
          <p className="text-[11px] text-[#202020]/55 dark:text-[#f5f5f7]/60 px-1">
            Un seul administrateur principal par groupe : l’ancien
            administrateur redeviendra simple membre dans ce groupe.
          </p>
        </div>

        <ActionButton
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={saving}
          disabled={!ownerId || ownerId === group?.ownerId}
        >
          {saving ? 'Enregistrement...' : 'Confirmer la réassignation'}
        </ActionButton>
      </form>
    </BottomSheetModal>
  );
};

/* ==================== 1B. EDIT GROUP MODAL ==================== */
interface EditGroupModalProps {
  group: Group | null;
  onClose: () => void;
  onSave: (patch: {
    name: string;
    description: string;
    theme: 'lime' | 'dark';
    logoUrl?: string;
    logoFileId?: string;
  }) => Promise<void> | void;
}

export const EditGroupModal: React.FC<EditGroupModalProps> = ({
  group,
  onClose,
  onSave,
}) => {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [theme, setTheme] = useState<'lime' | 'dark'>('lime');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (group) {
      setName(group.name);
      setDescription(group.description);
      setTheme(group.theme);
      setLogoFile(null);
      setLogoPreview(group.logoUrl ?? null);
      setRemoveLogo(false);
      setUploadError(null);
    }
  }, [group]);

  const handleSelectLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Veuillez choisir un fichier image (JPG, PNG ou WebP).');
      return;
    }
    setUploadError(null);
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setRemoveLogo(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!group || saving) return;
    setUploadError(null);
    setSaving(true);
    try {
      let logoUrl: string | undefined;
      let logoFileId: string | undefined;

      if (logoFile) {
        const up = await uploadGroupLogoToZenbase(logoFile, group.logoFileId);
        if (!up.ok || !up.data) {
          setUploadError(up.error ?? 'Impossible d’envoyer le logo.');
          setSaving(false);
          return;
        }
        logoUrl = up.data.url;
        logoFileId = up.data.fileId;
      } else if (removeLogo) {
        logoUrl = '';
        logoFileId = '';
      }

      await onSave({ name, description, theme, logoUrl, logoFileId });
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheetModal
      open={Boolean(group)}
      onClose={() => {
        if (!saving) onClose();
      }}
      title="Modifier le groupe"
      subtitle="Nom, description, logo et style de carte"
      maxWidthClass="sm:max-w-[440px]"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex items-center gap-3.5 rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] p-3">
          <input
            ref={logoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleSelectLogo}
            className="hidden"
          />
          {logoPreview ? (
            <img
              src={logoPreview}
              alt="Logo du groupe"
              className="w-14 h-14 rounded-2xl object-cover shrink-0 bg-white dark:bg-[#1c1c1f]"
            />
          ) : (
            <button
              type="button"
              onClick={() => logoInputRef.current?.click()}
              className="w-14 h-14 rounded-2xl bg-white dark:bg-[#1c1c1f] flex items-center justify-center text-[#202020]/50 dark:text-[#f5f5f7]/50 shrink-0"
            >
              <ImagePlus className="w-5 h-5" />
            </button>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-[#202020] dark:text-[#f5f5f7]">
              Logo du groupe
            </p>
            <div className="flex items-center gap-2 mt-1.5">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="text-xs font-semibold text-[#202020] dark:text-[#c9f158] hover:opacity-75"
              >
                {logoPreview ? 'Changer le logo' : 'Ajouter un logo'}
              </button>
              {logoPreview && (
                <button
                  type="button"
                  onClick={() => {
                    setLogoFile(null);
                    setLogoPreview(null);
                    setRemoveLogo(true);
                  }}
                  className="text-xs font-semibold text-[#dc2626] dark:text-red-400 hover:opacity-75 inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Supprimer</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3">
          <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
            Nom du groupe
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
          />
        </div>
        <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3">
          <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
            Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-transparent text-sm text-[#202020] dark:text-[#f5f5f7] focus:outline-none resize-none mt-1"
          />
        </div>
        <div>
          <p className="text-xs font-semibold text-[#202020] dark:text-[#f5f5f7] mb-2">
            Style de carte
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTheme('lime')}
              className={`h-11 rounded-full text-xs font-bold ${
                theme === 'lime'
                  ? 'bg-[#c9f158] text-[#202020] ring-2 ring-[#202020] dark:ring-[#f5f5f7]'
                  : 'bg-[#f2f3f5] text-[#202020] dark:bg-[#252529] dark:text-[#f5f5f7]'
              }`}
            >
              Lime Signature
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`h-11 rounded-full text-xs font-bold ${
                theme === 'dark'
                  ? 'bg-[#202020] text-[#c9f158] ring-2 ring-[#c9f158]'
                  : 'bg-[#f2f3f5] text-[#202020] dark:bg-[#252529] dark:text-[#f5f5f7]'
              }`}
            >
              Obsidian Noir
            </button>
          </div>
        </div>
        {uploadError && (
          <p className="text-xs font-medium text-[#dc2626] dark:text-red-400 bg-[#fef2f2] dark:bg-red-500/15 rounded-[14px] px-3 py-2">
            {uploadError}
          </p>
        )}
        <ActionButton
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          loading={saving}
        >
          {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
        </ActionButton>
      </form>
    </BottomSheetModal>
  );
};

/* ==================== 2. CREATE SHEET MODAL ==================== */
interface CreateSheetModalProps {
  open: boolean;
  ownedGroups: Group[];
  defaultGroupId: string;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    description: string;
    visibility: SheetVisibility;
    groupId: string;
    currency: Currency;
    amountType: AmountType;
    fixedAmount: number | null;
    targetAmount: number | null;
    isMandatory: boolean;
    expiresDays: number;
    asDraft: boolean;
    imageUrl?: string;
    imageFileId?: string;
  }) => Promise<void> | void;
}

export const CreateSheetModal: React.FC<CreateSheetModalProps> = ({
  open,
  ownedGroups,
  defaultGroupId,
  onClose,
  onSubmit,
}) => {
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [visibility, setVisibility] = useState<SheetVisibility>('private');
  const [groupId, setGroupId] = useState(defaultGroupId);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [amountType, setAmountType] = useState<AmountType>('fixed');
  const [fixedAmount, setFixedAmount] = useState('50');
  const [targetAmount, setTargetAmount] = useState('500');
  const [isMandatory, setIsMandatory] = useState(true);
  const [expiresDays, setExpiresDays] = useState('15');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setGroupId(defaultGroupId || ownedGroups[0]?.id || '');
      setVisibility(ownedGroups.length > 0 ? 'private' : 'public');
      setTitle('');
      setDescription('');
      setCurrency('USD');
      setAmountType('fixed');
      setFixedAmount('50');
      setTargetAmount('500');
      setIsMandatory(true);
      setExpiresDays('15');
      setPhotoFile(null);
      setPhotoPreview(null);
      setUploadError(null);
    }
  }, [open, defaultGroupId, ownedGroups]);

  const groupOptions = useMemo<DropdownOption<string>[]>(
    () =>
      ownedGroups.map((g) => ({
        value: g.id,
        label: g.name,
        description: g.description || undefined,
        trailing: g.theme === 'dark' ? 'Obsidian' : 'Lime',
        prefix: g.logoUrl ? (
          <img
            src={g.logoUrl}
            alt=""
            className="w-6 h-6 rounded-lg object-cover shrink-0"
          />
        ) : (
          <span
            className={`w-3 h-3 rounded-full shrink-0 ${
              g.theme === 'dark'
                ? 'bg-[#202020] ring-1 ring-white/30'
                : 'bg-[#c9f158] ring-1 ring-[#202020]/15'
            }`}
          />
        ),
      })),
    [ownedGroups]
  );

  const currencyOptions = useMemo<DropdownOption<Currency>[]>(
    () => [
      {
        value: 'USD',
        label: 'USD ($)',
        description: 'Dollar américain',
      },
      {
        value: 'CDF',
        label: 'CDF (FC)',
        description: 'Franc congolais',
      },
    ],
    []
  );

  const amountTypeOptions = useMemo<DropdownOption<AmountType>[]>(
    () => [
      {
        value: 'fixed',
        label: 'Montant fixe',
        description: 'Même montant pour tous',
      },
      {
        value: 'flexible',
        label: 'Montant libre',
        description: 'Contribution au choix',
      },
    ],
    []
  );

  const handleSelectPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Veuillez choisir un fichier image (JPG, PNG ou WebP).');
      return;
    }
    setUploadError(null);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  const dispatch = async (asDraft: boolean) => {
    if (submitting) return;
    if (!groupId) {
      setUploadError('Veuillez sélectionner le groupe porteur de cette fiche.');
      return;
    }
    setUploadError(null);
    setSubmitting(true);
    try {
      let imageUrl: string | undefined;
      let imageFileId: string | undefined;

      if (photoFile) {
        const up = await uploadSheetPhotoToZenbase(photoFile);
        if (!up.ok || !up.data) {
          setUploadError(up.error ?? 'Impossible d’envoyer la photo.');
          setSubmitting(false);
          return;
        }
        imageUrl = up.data.url;
        imageFileId = up.data.fileId;
      }

      const effectiveAmountType: AmountType =
        visibility === 'public' ? 'flexible' : amountType;

      await onSubmit({
        title,
        description,
        visibility,
        groupId,
        currency,
        amountType: effectiveAmountType,
        fixedAmount:
          effectiveAmountType === 'fixed' ? Number(fixedAmount) : null,
        targetAmount: Number(targetAmount) > 0 ? Number(targetAmount) : null,
        isMandatory: visibility === 'private' ? isMandatory : false,
        expiresDays: Number(expiresDays) || 0,
        asDraft,
        imageUrl,
        imageFileId,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <BottomSheetModal
      open={open}
      onClose={onClose}
      title="Nouvelle fiche de cotisation"
      maxWidthClass="sm:max-w-[480px]"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void dispatch(false);
        }}
        className="space-y-4"
      >
        <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] p-3 space-y-2.5">
          <input
            ref={photoInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={handleSelectPhoto}
            className="hidden"
          />
          {photoPreview ? (
            <div className="relative rounded-[14px] overflow-hidden aspect-[16/9] bg-white dark:bg-[#1c1c1f]">
              <img
                src={photoPreview}
                alt="Aperçu de la fiche"
                className="w-full h-full object-cover"
              />
            </div>
          ) : null}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-[#202020]/70 dark:text-[#f5f5f7]/70">
              <ImagePlus className="w-4 h-4 shrink-0" />
              <span className="font-semibold">
                Photo d’illustration (facultative)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="text-xs font-bold text-[#202020] dark:text-[#c9f158] hover:opacity-75"
              >
                {photoPreview ? 'Changer' : 'Ajouter'}
              </button>
              {photoPreview && (
                <button
                  type="button"
                  onClick={() => {
                    setPhotoFile(null);
                    setPhotoPreview(null);
                  }}
                  className="text-xs font-semibold text-[#dc2626] dark:text-red-400"
                >
                  Retirer
                </button>
              )}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-full bg-[#f2f3f5] dark:bg-[#252529]">
          <button
            type="button"
            onClick={() => setVisibility('private')}
            className={`h-10 rounded-full text-xs font-semibold transition-colors ${
              visibility === 'private'
                ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416]'
                : 'text-[#202020]/60 dark:text-[#f5f5f7]/60'
            }`}
          >
            Privée (Groupe)
          </button>
          <button
            type="button"
            onClick={() => {
              setVisibility('public');
              setAmountType('flexible');
            }}
            className={`h-10 rounded-full text-xs font-semibold transition-colors ${
              visibility === 'public'
                ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416]'
                : 'text-[#202020]/60 dark:text-[#f5f5f7]/60'
            }`}
          >
            Publique (Validation Admin)
          </button>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 block">
            Groupe porteur (obligatoire)
          </label>
          <Dropdown
            fullWidth
            searchable={ownedGroups.length > 4}
            tone="canvas"
            value={groupId}
            options={groupOptions}
            onChange={setGroupId}
            ariaLabel="Sélectionner le groupe porteur de la fiche"
            placeholder={
              ownedGroups.length === 0
                ? 'Aucun groupe administré'
                : 'Choisir un groupe...'
            }
            searchPlaceholder="Rechercher un groupe..."
            disabled={ownedGroups.length === 0}
          />
        </div>

        <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3">
          <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
            Titre
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex. Cotisation Janvier ou Projet Eau Potable"
            className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none"
          />
        </div>

        <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3">
          <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
            Description
          </label>
          <textarea
            rows={3}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Expliquez clairement l’utilisation des fonds..."
            className="w-full bg-transparent text-sm text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none resize-none mt-1"
          />
        </div>

        <div
          className={`grid gap-3 ${visibility === 'private' ? 'grid-cols-2' : 'grid-cols-1'}`}
        >
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 block">
              Devise
            </label>
            <Dropdown
              fullWidth
              tone="canvas"
              value={currency}
              options={currencyOptions}
              onChange={setCurrency}
              ariaLabel="Choisir la devise"
            />
          </div>

          {visibility === 'private' && (
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 block">
                Type de montant
              </label>
              <Dropdown
                fullWidth
                align="right"
                tone="canvas"
                value={amountType}
                options={amountTypeOptions}
                onChange={setAmountType}
                ariaLabel="Choisir le type de montant"
              />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {visibility === 'private' && amountType === 'fixed' && (
            <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3">
              <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
                Montant fixe ({currency})
              </label>
              <input
                type="number"
                min="1"
                required
                value={fixedAmount}
                onChange={(e) => setFixedAmount(e.target.value)}
                className="w-full bg-transparent text-sm font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
              />
            </div>
          )}

          <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3">
            <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
              Objectif ({currency})
            </label>
            <input
              type="number"
              min="0"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="w-full bg-transparent text-sm font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
            />
          </div>

          <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3">
            <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
              Expiration (jours)
            </label>
            <input
              type="number"
              min="0"
              value={expiresDays}
              onChange={(e) => setExpiresDays(e.target.value)}
              placeholder="0 = illimitée"
              className="w-full bg-transparent text-sm font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none"
            />
          </div>
        </div>

        {visibility === 'private' ? (
          <ToggleSwitch
            contained
            checked={isMandatory}
            onChange={setIsMandatory}
            label="Cotisation obligatoire"
            description="Priorisée chez les membres actifs du groupe"
          />
        ) : (
          <p className="text-xs text-[#202020]/60 dark:text-[#f5f5f7]/65 bg-[#f2f3f5] dark:bg-[#252529] rounded-[18px] px-4 py-3">
            Les fiches publiques (collecte de fonds) sont toujours à{' '}
            <strong className="text-[#202020] dark:text-[#f5f5f7]">
              montant libre
            </strong>{' '}
            et facultatives, puis passent en file de modération Super Admin avant
            publication.
          </p>
        )}

        {uploadError && (
          <p className="text-xs font-medium text-[#dc2626] dark:text-red-400 bg-[#fef2f2] dark:bg-red-500/15 rounded-[14px] px-3 py-2">
            {uploadError}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <ActionButton
            variant="secondary"
            size="md"
            disabled={submitting}
            onClick={() => void dispatch(true)}
          >
            Enregistrer brouillon
          </ActionButton>
          <ActionButton
            type="submit"
            variant="primary"
            size="md"
            loading={submitting}
          >
            {submitting
              ? 'Enregistrement...'
              : visibility === 'public'
                ? 'Soumettre à l’Admin'
                : 'Publier maintenant'}
          </ActionButton>
        </div>
      </form>
    </BottomSheetModal>
  );
};

/* ==================== 3. EDIT SHEET MODAL ==================== */
interface EditSheetModalProps {
  sheet: ContributionSheet | null;
  onClose: () => void;
  onSave: (patch: {
    title: string;
    description: string;
    targetAmount: number | null;
    imageUrl?: string;
    imageFileId?: string;
  }) => Promise<void> | void;
}

export const EditSheetModal: React.FC<EditSheetModalProps> = ({
  sheet,
  onClose,
  onSave,
}) => {
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [target, setTarget] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const lastSheetRef = React.useRef<ContributionSheet | null>(null);
  if (sheet) lastSheetRef.current = sheet;
  const activeSheet = sheet ?? lastSheetRef.current;

  useEffect(() => {
    if (sheet) {
      setTitle(sheet.title);
      setDescription(sheet.description);
      setTarget(sheet.targetAmount ? String(sheet.targetAmount) : '');
      setPhotoFile(null);
      setPhotoPreview(sheet.imageUrl ?? null);
      setRemovePhoto(false);
      setUploadError(null);
    }
  }, [sheet]);

  const handleSelectPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Veuillez choisir un fichier image (JPG, PNG ou WebP).');
      return;
    }
    setUploadError(null);
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
    setRemovePhoto(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSheet || saving) return;
    setUploadError(null);
    setSaving(true);
    try {
      let imageUrl: string | undefined;
      let imageFileId: string | undefined;

      if (photoFile) {
        const up = await uploadSheetPhotoToZenbase(
          photoFile,
          activeSheet.imageFileId
        );
        if (!up.ok || !up.data) {
          setUploadError(up.error ?? 'Impossible d’envoyer la photo.');
          setSaving(false);
          return;
        }
        imageUrl = up.data.url;
        imageFileId = up.data.fileId;
      } else if (removePhoto) {
        imageUrl = '';
        imageFileId = '';
      }

      await onSave({
        title,
        description,
        targetAmount: target ? Number(target) : null,
        imageUrl,
        imageFileId,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheetModal
      open={Boolean(sheet)}
      onClose={() => {
        if (!saving) onClose();
      }}
      title="Modifier la fiche"
      maxWidthClass="sm:max-w-[440px]"
    >
      {activeSheet && (
        <div className="space-y-4">
          {activeSheet.visibility === 'public' &&
            activeSheet.status === 'active' && (
              <p className="text-xs text-[#c2410c] dark:text-amber-300 bg-[#fff7ed] dark:bg-amber-500/15 rounded-[16px] px-3.5 py-2.5">
                Attention : modifier le titre, la description ou l’objectif
                d’une fiche publique déjà approuvée la repassera automatiquement
                en validation Administrateur.
              </p>
            )}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] p-3 space-y-2.5">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                onChange={handleSelectPhoto}
                className="hidden"
              />
              {photoPreview && (
                <div className="rounded-[14px] overflow-hidden aspect-[16/9] bg-white dark:bg-[#1c1c1f]">
                  <img
                    src={photoPreview}
                    alt="Photo de la fiche"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 inline-flex items-center gap-1.5">
                  <ImagePlus className="w-4 h-4" />
                  <span>Photo de la fiche</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="text-xs font-bold text-[#202020] dark:text-[#c9f158] hover:opacity-75"
                  >
                    {photoPreview ? 'Changer' : 'Ajouter'}
                  </button>
                  {photoPreview && (
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoFile(null);
                        setPhotoPreview(null);
                        setRemovePhoto(true);
                      }}
                      className="text-xs font-semibold text-[#dc2626] dark:text-red-400"
                    >
                      Supprimer
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3">
              <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
                Titre
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
              />
            </div>
            <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3">
              <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
                Description
              </label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-transparent text-sm text-[#202020] dark:text-[#f5f5f7] focus:outline-none resize-none mt-1"
              />
            </div>
            <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3">
              <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
                Objectif ({activeSheet.currency})
              </label>
              <input
                type="number"
                min="0"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="w-full bg-transparent text-sm font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
              />
            </div>
            {uploadError && (
              <p className="text-xs font-medium text-[#dc2626] dark:text-red-400 bg-[#fef2f2] dark:bg-red-500/15 rounded-[14px] px-3 py-2">
                {uploadError}
              </p>
            )}
            <ActionButton
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={saving}
            >
              {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
            </ActionButton>
          </form>
        </div>
      )}
    </BottomSheetModal>
  );
};

/* ==================== 4. PAYMENT TRACKING MODAL ==================== */
interface PaymentTrackingModalProps {
  sheet: ContributionSheet | null;
  activeMembers: GroupMember[];
  users: User[];
  contributions: Contribution[];
  onClose: () => void;
}

export const PaymentTrackingModal: React.FC<PaymentTrackingModalProps> = ({
  sheet,
  activeMembers,
  users,
  contributions,
  onClose,
}) => {
  const lastRef = React.useRef<{
    sheet: ContributionSheet;
    members: GroupMember[];
  } | null>(null);
  if (sheet) lastRef.current = { sheet, members: activeMembers };
  const current = sheet ? { sheet, members: activeMembers } : lastRef.current;

  const publicSheetContribs = current
    ? contributions.filter(
        (c) =>
          c.sheetId === current.sheet.id && c.paymentStatus === 'completed'
      )
    : [];

  return (
    <BottomSheetModal
      open={Boolean(sheet)}
      onClose={onClose}
      title={current?.sheet.title ?? 'Suivi des paiements'}
      subtitle={
        current?.sheet.visibility === 'public'
          ? 'Soutiens publics reçus'
          : 'Suivi des paiements'
      }
      maxWidthClass="sm:max-w-[480px]"
    >
      {current && current.sheet.visibility === 'public' ? (
        publicSheetContribs.length === 0 ? (
          <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/50 py-4 text-center">
            Aucune contribution confirmée sur cette cagnotte pour le moment.
          </p>
        ) : (
          <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
            {publicSheetContribs.map((c) => (
              <div
                key={c.id}
                className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#f2f3f5] dark:bg-[#252529] flex items-center justify-center text-xs font-bold text-[#202020] dark:text-[#f5f5f7] shrink-0">
                    {c.isAnonymous
                      ? 'A'
                      : c.contributorName.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] truncate">
                      {c.isAnonymous
                        ? 'Contributeur anonyme'
                        : c.contributorName}
                    </p>
                    <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55 tabular-nums truncate">
                      {c.isAnonymous
                        ? `${getOperatorMeta(c.operator).shortLabel} · Identité masquée`
                        : `${getOperatorMeta(c.operator).shortLabel} · ${c.phone}`}
                    </p>
                  </div>
                </div>
                <StatusBadge
                  label={formatMoney(c.amount, c.currency)}
                  tone="lime"
                  size="sm"
                  icon={<Check className="w-3.5 h-3.5" />}
                />
              </div>
            ))}
          </div>
        )
      ) : (
        current && (
          <div className="divide-y divide-[#f2f3f5] dark:divide-white/[0.06]">
            {current.members.map((m) => {
              const u = users.find((x) => x.id === m.userId);
              if (!u) return null;
              const totalPaid = contributions
                .filter(
                  (c) =>
                    c.sheetId === current.sheet.id &&
                    c.userId === u.id &&
                    c.paymentStatus === 'completed'
                )
                .reduce((a, b) => a + b.amount, 0);

              return (
                <div
                  key={m.id}
                  className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={u.name} src={u.avatarUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] truncate">
                        {u.name}
                      </p>
                      <p className="text-xs text-[#202020]/50 dark:text-[#f5f5f7]/55 tabular-nums">
                        {u.phone}
                      </p>
                    </div>
                  </div>
                  {totalPaid > 0 ? (
                    <StatusBadge
                      label={formatMoney(totalPaid, current.sheet.currency)}
                      tone="lime"
                      size="sm"
                      icon={<Check className="w-3.5 h-3.5" />}
                    />
                  ) : (
                    <StatusBadge
                      label="En retard"
                      tone="danger"
                      size="sm"
                      icon={<Clock className="w-3.5 h-3.5" />}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )
      )}
    </BottomSheetModal>
  );
};

/* ==================== 5. REQUEST WITHDRAWAL MODAL ==================== */
interface RequestWithdrawalModalProps {
  sheet: ContributionSheet | null;
  availableBalance: number;
  defaultPhone: string;
  onClose: () => void;
  onSubmit: (
    amount: number,
    destinationPhone: string
  ) => Promise<void> | void;
}

export const RequestWithdrawalModal: React.FC<RequestWithdrawalModalProps> = ({
  sheet,
  availableBalance,
  defaultPhone,
  onClose,
  onSubmit,
}) => {
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState(defaultPhone);
  const [submitting, setSubmitting] = useState(false);
  const lastRef = React.useRef<{
    sheet: ContributionSheet;
    availableBalance: number;
  } | null>(null);
  if (sheet) lastRef.current = { sheet, availableBalance };
  const current = sheet ? { sheet, availableBalance } : lastRef.current;

  useEffect(() => {
    if (sheet) {
      setAmount(String(availableBalance));
      setPhone(defaultPhone);
      setSubmitting(false);
    }
  }, [sheet, availableBalance, defaultPhone]);

  const detected = detectOperator(phone);

  return (
    <BottomSheetModal
      open={Boolean(sheet)}
      onClose={() => {
        if (!submitting) onClose();
      }}
      title="Demander un décaissement"
      maxWidthClass="sm:max-w-[440px]"
    >
      {current && (
        <div className="space-y-4">
          <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] p-3.5 flex items-center justify-between">
            <div>
              <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60">
                {current.sheet.title}
              </p>
              <p className="text-lg font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7] mt-0.5">
                Disponible :{' '}
                {formatMoney(current.availableBalance, current.sheet.currency)}
              </p>
            </div>
            <Wallet className="w-5 h-5 text-[#202020]/45 dark:text-[#f5f5f7]/45" />
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (submitting) return;
              setSubmitting(true);
              try {
                await onSubmit(Number(amount), phone);
              } finally {
                setSubmitting(false);
              }
            }}
            className="space-y-3.5"
          >
            <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-3">
              <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
                Montant à décaisser ({current.sheet.currency})
              </label>
              <input
                type="number"
                step={current.sheet.currency === 'USD' ? '0.01' : '500'}
                min="1"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-transparent text-xl font-bold tabular-nums text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70">
                  Numéro Mobile Money bénéficiaire
                </label>
                {detected && (
                  <StatusBadge
                    label={getOperatorMeta(detected).shortLabel}
                    tone="lime"
                  />
                )}
              </div>
              <PhoneInput
                value={phone}
                onChange={setPhone}
                required
              />
            </div>

            <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/60">
              Vous pourrez annuler cette demande tant que le Super
              Administrateur n’a pas démarré le traitement.
            </p>

            <ActionButton
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={submitting}
            >
              <Send className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
              <span>{submitting ? 'Envoi...' : 'Envoyer la demande'}</span>
            </ActionButton>
          </form>
        </div>
      )}
    </BottomSheetModal>
  );
};
