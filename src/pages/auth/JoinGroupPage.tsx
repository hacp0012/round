import React, { useEffect, useState } from 'react';
import { CheckCircle2, LogIn, UserPlus, Users } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router';
import { ActionButton, StatusBadge, SurfaceCard } from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';
import {
  getGroupByInviteCodeInZenbase,
  type GroupInvitePreview,
} from '../../services/domainService';

export const JoinGroupPage: React.FC = () => {
  const { inviteCode = '' } = useParams<{ inviteCode: string }>();
  const { currentUser, joinGroupByInviteCode } = useRound();
  const navigate = useNavigate();

  usePageSeo({
    title: 'Rejoindre un groupe',
    description:
      'Rejoignez directement un groupe de cotisation participative sur Round grâce à son lien d’invitation.',
    noIndex: true,
  });

  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<GroupInvitePreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinedSuccess, setJoinedSuccess] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    getGroupByInviteCodeInZenbase(inviteCode)
      .then((res) => {
        if (!active) return;
        if (!res.ok || !res.data) {
          setError(res.error ?? 'Lien d’invitation invalide ou expiré.');
          setPreview(null);
        } else {
          setPreview(res.data);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [inviteCode, currentUser?.id]);

  const handleJoin = async () => {
    if (!inviteCode || joining) return;
    setError(null);
    setJoining(true);
    const res = await joinGroupByInviteCode(inviteCode);
    setJoining(false);
    if (!res.ok || !res.data) {
      setError(res.error ?? 'Impossible de rejoindre ce groupe.');
      return;
    }
    setJoinedSuccess(true);
    const gid = res.data.group.id;
    setTimeout(() => {
      navigate(`/member/groups/${gid}`, { replace: true });
    }, 800);
  };

  if (loading) {
    return (
      <SurfaceCard tone="white" padding="lg" className="text-center space-y-3">
        <div className="w-8 h-8 rounded-full border-2 border-[#202020]/15 border-t-[#202020] dark:border-white/15 dark:border-t-[#c9f158] animate-spin mx-auto" />
        <p className="text-xs font-medium text-[#202020]/55 dark:text-[#f5f5f7]/55">
          Vérification du lien d’invitation...
        </p>
      </SurfaceCard>
    );
  }

  if (error || !preview) {
    return (
      <SurfaceCard tone="white" padding="lg" className="text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-[#fef2f2] dark:bg-red-500/15 text-[#dc2626] dark:text-red-400 mx-auto flex items-center justify-center">
          <Users className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-[#202020] dark:text-[#f5f5f7]">
            Invitation introuvable
          </h1>
          <p className="text-xs sm:text-sm text-[#202020]/60 dark:text-[#f5f5f7]/60 mt-1">
            {error ?? 'Ce lien d’invitation n’est plus valide.'}
          </p>
        </div>
        <ActionButton
          variant="primary"
          size="lg"
          fullWidth
          onClick={() => navigate(currentUser ? '/member' : '/public')}
        >
          Retour à l’accueil
        </ActionButton>
      </SurfaceCard>
    );
  }

  const { group, ownerName, activeMembersCount, alreadyMember } = preview;

  return (
    <SurfaceCard tone="white" padding="lg" className="space-y-5">
      <div className="flex flex-col items-center text-center space-y-3">
        {group.logoUrl ? (
          <img
            src={group.logoUrl}
            alt={group.name}
            className="w-16 h-16 rounded-2xl object-cover bg-[#f2f3f5] dark:bg-[#252529]"
          />
        ) : (
          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center font-bold text-xl ${
              group.theme === 'dark'
                ? 'bg-[#202020] text-[#c9f158]'
                : 'bg-[#c9f158] text-[#202020]'
            }`}
          >
            {group.name.slice(0, 2).toUpperCase()}
          </div>
        )}

        <div>
          <StatusBadge label="Lien d’adhésion volontaire" tone="lime" size="sm" />
          <h1 className="text-2xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-2">
            {group.name}
          </h1>
          <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/55 mt-1">
            Administré par <strong>{ownerName}</strong> · {activeMembersCount}{' '}
            membre{activeMembersCount > 1 ? 's' : ''} actif
            {activeMembersCount > 1 ? 's' : ''}
          </p>
        </div>
      </div>

      {group.description && (
        <p className="text-sm text-[#202020]/70 dark:text-[#f5f5f7]/70 bg-[#f2f3f5] dark:bg-[#252529] rounded-[18px] p-4 leading-relaxed">
          {group.description}
        </p>
      )}

      {joinedSuccess ? (
        <div className="rounded-[18px] bg-[#c9f158]/35 dark:bg-[#c9f158]/15 p-4 text-center space-y-2">
          <CheckCircle2 className="w-7 h-7 text-[#202020] dark:text-[#c9f158] mx-auto" />
          <p className="text-sm font-bold text-[#202020] dark:text-[#f5f5f7]">
            Vous avez rejoint « {group.name} » !
          </p>
          <p className="text-xs text-[#202020]/65 dark:text-[#f5f5f7]/65">
            Ouverture du groupe...
          </p>
        </div>
      ) : !currentUser ? (
        <div className="space-y-2.5">
          <p className="text-xs text-center text-[#202020]/60 dark:text-[#f5f5f7]/60">
            Connectez-vous ou créez un compte Membre pour rejoindre ce groupe.
          </p>
          <Link
            to="/login"
            state={{ from: `/join/${inviteCode}` }}
            className="block"
          >
            <ActionButton variant="primary" size="lg" fullWidth>
              <LogIn className="w-4 h-4" />
              <span>Se connecter pour rejoindre</span>
            </ActionButton>
          </Link>
          <Link
            to="/register"
            state={{ from: `/join/${inviteCode}` }}
            className="block"
          >
            <ActionButton variant="secondary" size="lg" fullWidth>
              <UserPlus className="w-4 h-4" />
              <span>Créer un compte Membre</span>
            </ActionButton>
          </Link>
        </div>
      ) : alreadyMember ? (
        <div className="space-y-3 text-center">
          <p className="text-xs font-semibold text-[#202020]/65 dark:text-[#f5f5f7]/65">
            Vous êtes déjà membre actif de ce groupe.
          </p>
          <ActionButton
            variant="primary"
            size="lg"
            fullWidth
            onClick={() => navigate(`/member/groups/${group.id}`)}
          >
            Ouvrir ce groupe
          </ActionButton>
        </div>
      ) : (
        <div className="space-y-2.5">
          <ActionButton
            variant="primary"
            size="lg"
            fullWidth
            loading={joining}
            onClick={() => void handleJoin()}
          >
            <Users className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
            <span>{joining ? 'Adhésion en cours...' : 'Rejoindre ce groupe'}</span>
          </ActionButton>
          <ActionButton
            variant="secondary"
            size="md"
            fullWidth
            disabled={joining}
            onClick={() => navigate('/member')}
          >
            Pas maintenant
          </ActionButton>
        </div>
      )}
    </SurfaceCard>
  );
};
