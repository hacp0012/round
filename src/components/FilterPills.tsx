import React from 'react';

export interface FilterOption<T extends string> {
  id: T;
  label: string;
}

interface FilterPillsProps<T extends string> {
  options: FilterOption<T>[];
  value: T;
  onChange: (value: T) => void;
  inactiveTone?: 'white' | 'canvas';
  size?: 'sm' | 'md';
}

export function FilterPills<T extends string>({
  options,
  value,
  onChange,
  inactiveTone = 'white',
  size = 'md',
}: FilterPillsProps<T>) {
  const inactiveClass =
    inactiveTone === 'white'
      ? 'bg-white text-[#202020] hover:bg-[#e8eaee] dark:bg-[#1c1c1f] dark:text-[#f5f5f7] dark:hover:bg-[#27272b]'
      : 'bg-[#f2f3f5] text-[#202020] hover:bg-[#e5e7eb] dark:bg-[#252529] dark:text-[#f5f5f7] dark:hover:bg-[#313137]';
  const heightClass = size === 'sm' ? 'h-9 px-3.5' : 'h-10 px-4';

  return (
    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
      {options.map((opt) => {
        const active = value === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            className={`${heightClass} rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              active
                ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416] dark:font-bold'
                : inactiveClass
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
