import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { formatMoney } from '../utils/format';
import { ActionButton, IconButton } from './ActionButton';
import { SurfaceCard } from './SurfaceCard';

interface BalanceSummaryCardProps {
  totalUsd: number;
  totalCdf: number;
  hideAmounts: boolean;
  onToggleHide: () => void;
  ctaLabel: string;
  ctaDisabled?: boolean;
  onCtaClick: () => void;
}

export const BalanceSummaryCard: React.FC<BalanceSummaryCardProps> = ({
  totalUsd,
  totalCdf,
  hideAmounts,
  onToggleHide,
  ctaLabel,
  ctaDisabled = false,
  onCtaClick,
}) => {
  return (
    <SurfaceCard tone="white" padding="md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55">
            Total cotisé (USD)
          </p>
          <p className="text-[28px] sm:text-[36px] font-bold tracking-tight tabular-nums text-[#202020] dark:text-[#f5f5f7] mt-1 leading-none">
            {hideAmounts ? '••••••' : formatMoney(totalUsd, 'USD')}
          </p>
          {totalCdf > 0 && (
            <p className="text-xs font-medium text-[#202020]/50 dark:text-[#f5f5f7]/55 tabular-nums mt-1.5 sm:mt-2">
              + {hideAmounts ? '••••' : formatMoney(totalCdf, 'CDF')} en Francs
              Congolais
            </p>
          )}
        </div>
        <IconButton
          onClick={onToggleHide}
          aria-label={
            hideAmounts ? 'Afficher les montants' : 'Masquer les montants'
          }
          className="w-10 h-10 text-[#202020]/70 dark:text-[#f5f5f7]/75"
        >
          {hideAmounts ? (
            <Eye className="w-4 h-4" />
          ) : (
            <EyeOff className="w-4 h-4" />
          )}
        </IconButton>
      </div>

      <div className="mt-4 sm:mt-5">
        <ActionButton
          variant="primary"
          size="lg"
          fullWidth
          disabled={ctaDisabled}
          onClick={onCtaClick}
        >
          {ctaLabel}
        </ActionButton>
      </div>
    </SurfaceCard>
  );
};
