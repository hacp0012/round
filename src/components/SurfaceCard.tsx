import React from 'react';

export type SurfaceTone = 'white' | 'canvas' | 'lime' | 'dark';

interface SurfaceCardProps extends React.HTMLAttributes<HTMLDivElement> {
  tone?: SurfaceTone;
  padding?: 'sm' | 'md' | 'lg';
  className?: string;
  children: React.ReactNode;
}

const toneClasses: Record<SurfaceTone, string> = {
  white: 'bg-white text-[#202020] dark:bg-[#1c1c1f] dark:text-[#f5f5f7]',
  canvas: 'bg-[#f2f3f5] text-[#202020] dark:bg-[#252529] dark:text-[#f5f5f7]',
  lime: 'bg-[#c9f158] text-[#202020]',
  dark: 'bg-[#202020] text-white dark:bg-[#232328]',
};

const padClasses: Record<NonNullable<SurfaceCardProps['padding']>, string> = {
  sm: 'p-3.5 rounded-[20px]',
  md: 'p-4 sm:p-5 rounded-[22px] sm:rounded-[26px]',
  lg: 'p-4 sm:p-7 rounded-[24px] sm:rounded-[28px]',
};

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  tone = 'white',
  padding = 'md',
  className = '',
  children,
  ...rest
}) => {
  return (
    <div
      className={`${toneClasses[tone]} ${padClasses[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
};
