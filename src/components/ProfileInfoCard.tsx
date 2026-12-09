import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Mail,
  MapPin,
  Phone,
  User as UserIcon,
} from 'lucide-react';
import { User } from '../types/round';
import { AVATAR_MAX_INPUT_BYTES } from '../utils/imageCrop';
import { ActionButton } from './ActionButton';
import { Avatar } from './Avatar';
import { AvatarCropModal } from './AvatarCropModal';
import { PhoneInput } from './PhoneInput';
import { SurfaceCard } from './SurfaceCard';

interface ProfileInfoCardProps {
  user: User;
  roleLabel?: string;
  onSave: (patch: {
    name: string;
    email: string;
    phone: string;
    address: string;
  }) => Promise<boolean> | boolean;
  onUploadAvatar?: (compressedFile: File) => Promise<boolean>;
}

export const ProfileInfoCard: React.FC<ProfileInfoCardProps> = ({
  user,
  roleLabel,
  onSave,
  onUploadAvatar,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);
  const [address, setAddress] = useState(user.address ?? '');

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  useEffect(() => {
    if (!editing) {
      setName(user.name);
      setEmail(user.email);
      setPhone(user.phone);
      setAddress(user.address ?? '');
    }
  }, [user, editing]);

  const startEdit = () => {
    setName(user.name);
    setEmail(user.email);
    setPhone(user.phone);
    setAddress(user.address ?? '');
    setEditing(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const saved = await onSave({ name, email, phone, address });
    setSaving(false);
    if (saved) {
      setEditing(false);
    }
  };

  const triggerFilePicker = () => {
    setAvatarError(null);
    fileInputRef.current?.click();
  };

  const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setAvatarError('Veuillez sélectionner un fichier image (JPG, PNG ou WebP).');
      return;
    }
    if (file.size > AVATAR_MAX_INPUT_BYTES) {
      setAvatarError('L’image est trop volumineuse (maximum 15 Mo).');
      return;
    }

    setAvatarError(null);
    setSelectedFile(file);
  };

  const handleConfirmAvatar = async (compressedFile: File): Promise<boolean> => {
    if (!onUploadAvatar) return false;
    return onUploadAvatar(compressedFile);
  };

  return (
    <div className="space-y-3.5 sm:space-y-5">
      <div className="flex flex-col items-center pt-1 sm:pt-2 pb-0.5 sm:pb-1">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={handleFileSelected}
          className="hidden"
          aria-label="Choisir une photo de profil"
        />

        <div className="relative">
          <Avatar name={user.name} src={user.avatarUrl} size="xl" ring />
          <button
            type="button"
            onClick={triggerFilePicker}
            aria-label="Modifier la photo de profil"
            title="Changer la photo de profil"
            className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-[#202020] dark:bg-[#c9f158] flex items-center justify-center text-white dark:text-[#141416] shadow-sm active:scale-95 transition-transform"
          >
            <Camera className="w-4 h-4" />
          </button>
        </div>

        <h1 className="text-lg sm:text-xl font-bold text-[#202020] dark:text-[#f5f5f7] mt-2.5 sm:mt-3">
          {user.name}
        </h1>
        <p className="text-xs font-medium text-[#202020]/55 dark:text-[#f5f5f7]/60 mt-0.5">
          {roleLabel ??
            (user.role === 'super_admin'
              ? 'Super Administrateur'
              : 'Membre Round')}
        </p>

        {onUploadAvatar && (
          <button
            type="button"
            onClick={triggerFilePicker}
            className="mt-2 text-xs font-semibold text-[#202020]/70 hover:text-[#202020] dark:text-[#c9f158] dark:hover:opacity-80 transition-opacity"
          >
            Modifier la photo de profil
          </button>
        )}

        {avatarError && (
          <p className="mt-2 text-xs font-medium text-[#dc2626] dark:text-red-400 bg-[#fef2f2] dark:bg-red-500/15 rounded-[14px] px-3 py-1.5">
            {avatarError}
          </p>
        )}
      </div>

      <SurfaceCard tone="white" padding="md">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <h2 className="text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
            Infos personnelles
          </h2>
          {!editing && (
            <button
              type="button"
              onClick={startEdit}
              className="text-xs font-semibold text-[#202020] dark:text-[#f5f5f7] hover:opacity-70"
            >
              Modifier
            </button>
          )}
        </div>

        {!editing ? (
          <div className="space-y-3 sm:space-y-4">
            <div className="flex items-start gap-3.5">
              <UserIcon className="w-4 h-4 text-[#202020]/50 dark:text-[#f5f5f7]/50 mt-1 shrink-0" />
              <div>
                <p className="text-[11px] text-[#202020]/45 dark:text-[#f5f5f7]/45">
                  Nom
                </p>
                <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7]">
                  {user.name}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <Mail className="w-4 h-4 text-[#202020]/50 dark:text-[#f5f5f7]/50 mt-1 shrink-0" />
              <div>
                <p className="text-[11px] text-[#202020]/45 dark:text-[#f5f5f7]/45">
                  E-mail
                </p>
                <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7]">
                  {user.email}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <Phone className="w-4 h-4 text-[#202020]/50 dark:text-[#f5f5f7]/50 mt-1 shrink-0" />
              <div>
                <p className="text-[11px] text-[#202020]/45 dark:text-[#f5f5f7]/45">
                  Téléphone
                </p>
                <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] tabular-nums">
                  {user.phone}
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <MapPin className="w-4 h-4 text-[#202020]/50 dark:text-[#f5f5f7]/50 mt-1 shrink-0" />
              <div>
                <p className="text-[11px] text-[#202020]/45 dark:text-[#f5f5f7]/45">
                  Adresse
                </p>
                <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7]">
                  {user.address || 'Kinshasa, RDC'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-2.5">
              <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
                Nom
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
              />
            </div>
            <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-2.5">
              <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
                E-mail
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
              />
            </div>
            <PhoneInput
              label="Téléphone"
              value={phone}
              onChange={setPhone}
              required
            />
            <div className="rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529] px-4 py-2.5">
              <label className="text-[11px] text-[#202020]/50 dark:text-[#f5f5f7]/55 block">
                Adresse
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold text-[#202020] dark:text-[#f5f5f7] focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <ActionButton
                type="submit"
                variant="primary"
                size="md"
                loading={saving}
              >
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </ActionButton>
              <ActionButton
                variant="secondary"
                size="md"
                disabled={saving}
                onClick={() => setEditing(false)}
              >
                Annuler
              </ActionButton>
            </div>
          </form>
        )}
      </SurfaceCard>

      <AvatarCropModal
        open={Boolean(selectedFile)}
        file={selectedFile}
        onClose={() => setSelectedFile(null)}
        onConfirm={handleConfirmAvatar}
      />
    </div>
  );
};
