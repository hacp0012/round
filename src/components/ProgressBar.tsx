import React from 'react';

interface ProgressBarProps {
  percent: number;
  tone?: 'lime' | 'dark';
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  percent,
  tone = 'lime',
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div className="h-2.5 w-full rounded-full bg-[#f2f3f5] dark:bg-[#27272b] overflow-hidden">
      <div
        className={`h-full rounded-full transition-all duration-300 ${
          tone === 'lime'
            ? 'bg-[#c9f158]'
            : 'bg-[#202020] dark:bg-[#f5f5f7]'
        }`}
        style={{ width: `${clamped > 0 ? Math.max(clamped, 4) : 0}%` }}
      />
    </div>
  );
};
