import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { formatMoney } from '../utils/format';
import { ActionButton } from './ActionButton';
import { SurfaceCard } from './SurfaceCard';

interface PublicHeroBannerProps {
  isAuthenticated: boolean;
  activeCount: number;
  totalUsdCollected: number;
  totalCdfCollected: number;
  onPrimaryAction: () => void;
}

export const PublicHeroBanner: React.FC<PublicHeroBannerProps> = ({
  isAuthenticated,
  activeCount,
  totalUsdCollected,
  totalCdfCollected,
  onPrimaryAction,
}) => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-4 items-stretch">
      <SurfaceCard
        tone="white"
        padding="lg"
        className="lg:col-span-7 flex flex-col justify-between"
      >
        <div>
          <p className="text-xs font-medium text-[#202020]/55 dark:text-[#f5f5f7]/55">
            Espace Public · Cagnottes vérifiées par Round
          </p>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-[#202020] dark:text-[#f5f5f7] mt-1.5 sm:mt-2 leading-[1.12] [text-wrap:balance]">
            Soutenez des projets collectifs en toute transparence.
          </h1>
          <p className="text-sm sm:text-[15px] text-[#202020]/60 dark:text-[#f5f5f7]/65 mt-2 sm:mt-3 max-w-xl leading-relaxed">
            Chaque cagnotte publique est vérifiée avant publication. Contribuez
            instantanément par M-Pesa, Airtel Money ou Orange Money, avec ou sans
            compte.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 mt-4 sm:mt-6">
          <ActionButton variant="primary" size="lg" onClick={onPrimaryAction}>
            <span>
              {isAuthenticated ? 'Mon Espace Membre' : 'Connexion / Inscription'}
            </span>
            {isAuthenticated && (
              <ArrowUpRight className="w-4 h-4 text-[#c9f158] dark:text-[#141416]" />
            )}
          </ActionButton>
          <a
            href="#cagnottes-ouvertes"
            className="h-11 sm:h-12 px-4 sm:px-5 rounded-full bg-[#f2f3f5] dark:bg-[#252529] text-[#202020] dark:text-[#f5f5f7] text-sm font-semibold inline-flex items-center whitespace-nowrap hover:bg-[#e7e9ed] dark:hover:bg-[#313137] transition-colors"
          >
            Voir les cagnottes ({activeCount})
          </a>
        </div>
      </SurfaceCard>

      <div className="lg:col-span-5 relative overflow-hidden bg-[#c9f158] rounded-[22px] sm:rounded-[28px] p-4 sm:p-7 flex flex-col justify-between text-[#202020]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6 flex flex-col justify-center gap-0.5 -rotate-12 opacity-[0.12] text-[#4d6605] font-bold text-[30px] leading-[1.05] tracking-tight whitespace-nowrap"
        >
          <span>ROUND.ROUND.ROUND.ROUND.</span>
          <span>.ROUND.ROUND.ROUND.ROUND</span>
          <span>ROUND.ROUND.ROUND.ROUND.</span>
          <span>.ROUND.ROUND.ROUND.ROUND</span>
        </div>

        <div className="relative z-10 flex items-center justify-between">
          <span className="text-2xl font-bold tracking-tight">R.</span>
          <span className="text-xs font-semibold text-[#202020]/70">
            Collectes publiques actives
          </span>
        </div>

        <div className="relative z-10 mt-4 sm:mt-6 space-y-2.5 sm:space-y-3">
          <div>
            <p className="text-xs font-medium text-[#202020]/65">
              Volume collecté en USD
            </p>
            <p className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums">
              {formatMoney(totalUsdCollected, 'USD')}
            </p>
          </div>
          <div className="pt-1.5 sm:pt-2 flex items-center justify-between text-xs font-semibold text-[#202020]/80">
            <span>Volume en CDF</span>
            <span className="tabular-nums">
              {formatMoney(totalCdfCollected, 'CDF')}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
