import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant =
  | 'primary'
  | 'lime'
  | 'secondary'
  | 'white'
  | 'danger'
  | 'dangerSoft';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ActionButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[#202020] text-white hover:bg-[#2c2c2c] dark:bg-[#c9f158] dark:text-[#141416] dark:font-bold dark:hover:brightness-95',
  lime: 'bg-[#c9f158] text-[#202020] font-bold hover:brightness-[0.97]',
  secondary:
    'bg-[#f2f3f5] text-[#202020] hover:bg-[#e7e9ed] dark:bg-[#27272b] dark:text-[#f5f5f7] dark:hover:bg-[#323238]',
  white:
    'bg-white text-[#202020] hover:bg-[#e8eaee] dark:bg-[#1c1c1f] dark:text-[#f5f5f7] dark:hover:bg-[#27272b]',
  danger: 'bg-[#dc2626] text-white hover:bg-[#b91c1c]',
  dangerSoft:
    'bg-[#fef2f2] text-[#dc2626] hover:bg-[#fee2e2] dark:bg-red-500/15 dark:text-red-400 dark:hover:bg-red-500/25',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs',
  md: 'h-11 px-5 text-xs',
  lg: 'h-13 px-6 text-sm',
};

export const ActionButton: React.FC<ActionButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...props
}) => {
  const isDisabled = Boolean(disabled || loading);
  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`cursor-pointer rounded-full font-semibold inline-flex items-center justify-center gap-2 transition-all active:scale-[0.985] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap ${
        variantClasses[variant]
      } ${sizeClasses[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
      {children}
    </button>
  );
};

interface IconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: 'white' | 'canvas';
  size?: 'sm' | 'md';
  loading?: boolean;
}

export const IconButton: React.FC<IconButtonProps> = ({
  tone = 'canvas',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...props
}) => {
  const toneClass =
    tone === 'white'
      ? 'bg-white dark:bg-[#1c1c1f] hover:bg-[#e8eaee] dark:hover:bg-[#27272b]'
      : 'bg-[#f2f3f5] dark:bg-[#27272b] hover:bg-[#e7e9ed] dark:hover:bg-[#323238]';
  const sizeClass =
    size === 'sm' ? 'w-9 h-9 rounded-full' : 'w-11 h-11 rounded-2xl';
  return (
    <button
      type={type}
      disabled={Boolean(disabled || loading)}
      className={`cursor-pointer ${toneClass} ${sizeClass} flex items-center justify-center text-[#202020] dark:text-[#f5f5f7] active:scale-95 transition-all shrink-0 disabled:opacity-45 disabled:cursor-not-allowed ${className}`}
      {...props}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : children}
    </button>
  );
};
