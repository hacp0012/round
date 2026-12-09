import React from 'react';

export type BadgeTone = 'lime' | 'warning' | 'danger' | 'neutral' | 'dark';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  size?: 'xs' | 'sm';
  icon?: React.ReactNode;
}

const toneClasses: Record<BadgeTone, string> = {
  lime: 'bg-[#c9f158] text-[#202020]',
  warning:
    'bg-[#fff7ed] text-[#c2410c] dark:bg-amber-500/15 dark:text-amber-300',
  danger: 'bg-[#fef2f2] text-[#dc2626] dark:bg-red-500/15 dark:text-red-400',
  neutral:
    'bg-[#f2f3f5] text-[#202020]/70 dark:bg-[#27272b] dark:text-[#f5f5f7]/75',
  dark: 'bg-[#202020] text-white dark:bg-[#f5f5f7] dark:text-[#141416]',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone = 'neutral',
  size = 'xs',
  icon,
}) => {
  const sizeClass =
    size === 'xs' ? 'text-[10px] px-2 py-0.5' : 'text-[11px] px-2.5 py-1';
  return (
    <span
      className={`inline-flex items-center gap-1 font-bold rounded-full whitespace-nowrap shrink-0 ${toneClasses[tone]} ${sizeClass}`}
    >
      {icon}
      <span>{label}</span>
    </span>
  );
};
