import React from 'react';

interface KpiCardProps {
  label: string;
  value: string;
  helper?: string;
  tone?: 'white' | 'lime' | 'dark';
  compact?: boolean;
}

export const KpiCard: React.FC<KpiCardProps> = ({
  label,
  value,
  helper,
  tone = 'white',
  compact = false,
}) => {
  const containerClass =
    tone === 'lime'
      ? 'bg-[#c9f158] text-[#202020]'
      : tone === 'dark'
        ? 'bg-[#202020] dark:bg-[#232328] text-white'
        : 'bg-white dark:bg-[#1c1c1f] text-[#202020] dark:text-[#f5f5f7]';

  const labelClass =
    tone === 'dark'
      ? 'text-white/55'
      : tone === 'lime'
        ? 'text-[#202020]/65'
        : 'text-[#202020]/50 dark:text-[#f5f5f7]/55';

  const valueClass =
    tone === 'dark'
      ? 'text-[#c9f158]'
      : tone === 'lime'
        ? 'text-[#202020]'
        : 'text-[#202020] dark:text-[#f5f5f7]';

  return (
    <div
      className={`${containerClass} ${
        compact
          ? 'rounded-[20px] sm:rounded-[24px] p-3.5 sm:p-5'
          : 'rounded-[22px] sm:rounded-[28px] p-4 sm:p-6'
      }`}
    >
      <p className={`text-xs font-medium ${labelClass}`}>{label}</p>
      <p
        className={`text-2xl sm:text-3xl font-bold tabular-nums mt-1 ${valueClass}`}
      >
        {value}
      </p>
      {helper && (
        <p className={`text-[11px] sm:text-xs mt-1.5 tabular-nums ${labelClass}`}>
          {helper}
        </p>
      )}
    </div>
  );
};
