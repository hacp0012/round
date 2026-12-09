import React from 'react';
import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router';
import { ActionButton, SurfaceCard } from '../../components';
import { useRound } from '../../context/RoundContext';
import { usePageSeo } from '../../hooks/usePageSeo';

export const NotFoundPage: React.FC = () => {
  const { currentUser } = useRound();

  usePageSeo({
    title: 'Page introuvable (404)',
    description:
      'La page demandée n’existe pas ou a été déplacée sur la plateforme Round.',
    noIndex: true,
  });

  return (
    <SurfaceCard tone="white" padding="lg" className="space-y-5 text-center">
      <div className="relative overflow-hidden rounded-[22px] bg-[#202020] dark:bg-[#252529] text-white p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 -top-8 w-36 h-36 rounded-full bg-white/[0.05]"
        />
        <p className="text-xs font-semibold text-[#c9f158] tracking-wide">
          Erreur 404
        </p>
        <p className="text-6xl font-bold tracking-tight tabular-nums mt-1 leading-none">
          404
        </p>
      </div>

      <div className="space-y-1.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7]">
          Cette page est introuvable
        </h1>
        <p className="text-sm text-[#202020]/60 dark:text-[#f5f5f7]/60 leading-relaxed">
          Le lien que vous avez suivi n’existe pas ou a été déplacé. Retournez
          vers votre espace ou explorez les cagnottes publiques.
        </p>
      </div>

      <div className="space-y-2.5 pt-1">
        <Link to={currentUser ? '/member' : '/public'} className="block">
          <ActionButton variant="primary" size="lg" fullWidth>
            <ArrowLeft className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
            <span>
              {currentUser
                ? 'Retour à mon Espace Membre'
                : 'Retour à l’accueil'}
            </span>
          </ActionButton>
        </Link>
        <Link to="/public" className="block">
          <ActionButton variant="secondary" size="md" fullWidth>
            <Compass className="w-4 h-4" />
            <span>Voir les cagnottes publiques</span>
          </ActionButton>
        </Link>
      </div>
    </SurfaceCard>
  );
};
