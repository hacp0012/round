import React from 'react';

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
  description?: string;
  contained?: boolean;
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked,
  onChange,
  label,
  description,
  contained = false,
}) => {
  const switchControl = (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 ${
        checked ? 'bg-[#c9f158]' : 'bg-[#d4d7dd] dark:bg-[#35353d]'
      }`}
    >
      <span
        className={`block w-5 h-5 rounded-full bg-white dark:bg-[#141416] transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  );

  if (!label) return switchControl;

  return (
    <div
      className={`flex items-center justify-between gap-3 ${
        contained
          ? 'px-4 py-3.5 rounded-[18px] bg-[#f2f3f5] dark:bg-[#252529]'
          : 'py-3'
      }`}
    >
      <div className="min-w-0">
        <p className="text-sm font-semibold text-[#202020] dark:text-[#f5f5f7]">
          {label}
        </p>
        {description && (
          <p className="text-xs text-[#202020]/55 dark:text-[#f5f5f7]/55 mt-0.5">
            {description}
          </p>
        )}
      </div>
      {switchControl}
    </div>
  );
};
