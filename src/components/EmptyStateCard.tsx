import React from 'react';
import { ActionButton } from './ActionButton';

interface EmptyStateCardProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'white' | 'canvas';
}

export const EmptyStateCard: React.FC<EmptyStateCardProps> = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  tone = 'white',
}) => {
  return (
    <div
      className={`${
        tone === 'white'
          ? 'bg-white dark:bg-[#1c1c1f] rounded-[22px] sm:rounded-[28px] p-5 sm:p-9'
          : 'bg-[#f2f3f5] dark:bg-[#252529] rounded-[18px] p-4 sm:p-5'
      } text-center`}
    >
      {icon && (
        <div className="flex justify-center text-[#202020]/30 dark:text-[#f5f5f7]/30 mb-3">
          {icon}
        </div>
      )}
      <p className="text-sm sm:text-base font-bold text-[#202020] dark:text-[#f5f5f7]">
        {title}
      </p>
      {description && (
        <p className="text-xs sm:text-sm text-[#202020]/55 dark:text-[#f5f5f7]/55 mt-1">
          {description}
        </p>
      )}
      {actionLabel && onAction && (
        <div className="mt-4">
          <ActionButton onClick={onAction}>{actionLabel}</ActionButton>
        </div>
      )}
    </div>
  );
};
