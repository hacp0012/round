import React from 'react';
import { Search } from 'lucide-react';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  tone?: 'white' | 'canvas';
  className?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({
  value,
  onChange,
  placeholder = 'Rechercher...',
  tone = 'white',
  className = '',
}) => {
  return (
    <div
      className={`${
        tone === 'white'
          ? 'bg-white dark:bg-[#1c1c1f]'
          : 'bg-[#f2f3f5] dark:bg-[#252529]'
      } rounded-full px-4 h-11 flex items-center gap-2.5 ${className}`}
    >
      <Search className="w-4 h-4 text-[#202020]/45 dark:text-[#f5f5f7]/45 shrink-0" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-transparent text-sm text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/40 dark:placeholder:text-[#f5f5f7]/40 focus:outline-none"
      />
    </div>
  );
};
