import React, { useEffect, useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  ring?: boolean;
  className?: string;
}

const sizeClasses: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[11px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-24 h-24 text-2xl',
};

export const Avatar: React.FC<AvatarProps> = ({
  name,
  src,
  size = 'md',
  ring = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  const ringClass = ring
    ? 'ring-2 ring-[#c9f158] ring-offset-2 ring-offset-white dark:ring-offset-[#1c1c1f]'
    : '';

  const safeSrc = src && !src.startsWith('/src/assets/') ? src : undefined;

  if (safeSrc && !imgFailed) {
    return (
      <img
        src={safeSrc}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClasses[size]} rounded-full object-cover shrink-0 bg-[#f2f3f5] dark:bg-[#27272b] ${ringClass} ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${sizeClasses[size]} rounded-full shrink-0 bg-[#202020] dark:bg-[#2f2f35] text-white font-semibold flex items-center justify-center select-none ${ringClass} ${className}`}
    >
      {initials || 'R'}
    </div>
  );
};
