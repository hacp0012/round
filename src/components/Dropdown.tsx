import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { useDismissableLayer } from '../hooks/useDismissableLayer';

export interface DropdownOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  searchText?: string;
  prefix?: React.ReactNode;
  trailing?: string;
}

interface DropdownProps<T extends string = string> {
  value: T;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
  placeholder?: string;
  ariaLabel?: string;
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  align?: 'left' | 'right';
  size?: 'sm' | 'md';
  tone?: 'canvas' | 'white' | 'transparent' | 'dark';
  fullWidth?: boolean;
  triggerClassName?: string;
  menuClassName?: string;
  trailingIcon?: React.ReactNode;
  renderValue?: (selected: DropdownOption<T> | undefined) => React.ReactNode;
}

export function Dropdown<T extends string = string>({
  value,
  options,
  onChange,
  placeholder = 'Sélectionner...',
  ariaLabel,
  disabled = false,
  searchable = false,
  searchPlaceholder = 'Rechercher...',
  align = 'left',
  size = 'md',
  tone = 'canvas',
  fullWidth = false,
  triggerClassName = '',
  menuClassName = '',
  trailingIcon,
  renderValue,
}: DropdownProps<T>) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const close = () => setOpen(false);

  // Supports Escape on desktop, system Back button (popstate) on mobile, and outside click
  useDismissableLayer(open, close, {
    containerRef,
    closeOnOutsideClick: true,
  });

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const hay = `${opt.label} ${opt.description ?? ''} ${opt.trailing ?? ''} ${opt.searchText ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query]);

  useEffect(() => {
    if (disabled && open) {
      setOpen(false);
    }
  }, [disabled, open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      const currentIdx = options.findIndex((o) => o.value === value);
      setHighlightedIndex(currentIdx >= 0 ? currentIdx : 0);
      if (searchable) {
        window.setTimeout(() => searchInputRef.current?.focus(), 40);
      }
    }
  }, [open, options, value, searchable]);

  useEffect(() => {
    if (highlightedIndex >= filteredOptions.length) {
      setHighlightedIndex(0);
    }
  }, [filteredOptions.length, highlightedIndex]);

  const handleTriggerKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
      if (!open) {
        e.preventDefault();
        setOpen(true);
        return;
      }
    }
    if (!open) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((idx) =>
        filteredOptions.length === 0 ? 0 : (idx + 1) % filteredOptions.length
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((idx) =>
        filteredOptions.length === 0
          ? 0
          : (idx - 1 + filteredOptions.length) % filteredOptions.length
      );
    } else if (e.key === 'Enter' && filteredOptions[highlightedIndex]) {
      e.preventDefault();
      onChange(filteredOptions[highlightedIndex].value);
      setOpen(false);
    }
  };

  const toneClasses =
    tone === 'white'
      ? 'bg-white text-[#202020] hover:bg-[#f7f8fa] dark:bg-[#1c1c1f] dark:text-[#f5f5f7] dark:hover:bg-[#27272b]'
      : tone === 'dark'
        ? 'bg-[#202020] text-white hover:bg-[#202020] dark:bg-[#2c2c32] dark:text-[#f5f5f7] dark:hover:bg-[#2c2c32] dark:ring-1 dark:ring-[#c9f158]/50'
        : tone === 'transparent'
          ? 'bg-transparent text-[#202020] hover:bg-[#202020]/5 dark:text-[#f5f5f7] dark:hover:bg-white/10'
          : 'bg-[#f2f3f5] text-[#202020] hover:bg-[#e7e9ed] dark:bg-[#252529] dark:text-[#f5f5f7] dark:hover:bg-[#2f2f35]';

  const sizeClasses =
    size === 'sm'
      ? 'h-9 px-3 rounded-full text-xs'
      : 'min-h-[44px] px-3.5 rounded-[16px] text-sm';

  return (
    <div
      ref={containerRef}
      className={`relative ${fullWidth ? 'block w-full' : 'inline-block'}`}
    >
      <button
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        onKeyDown={handleTriggerKeyDown}
        className={`inline-flex items-center justify-between gap-2 font-semibold transition-colors whitespace-nowrap disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#202020]/25 dark:focus-visible:ring-[#c9f158]/40 ${
          fullWidth ? 'w-full' : ''
        } ${toneClasses} ${sizeClasses} ${triggerClassName}`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
          {renderValue
            ? renderValue(selectedOption)
            : selectedOption ? (
                <>
                  {selectedOption.prefix}
                  <span className="truncate">{selectedOption.label}</span>
                </>
              ) : (
                <span className="text-[#202020]/45 dark:text-[#f5f5f7]/45">
                  {placeholder}
                </span>
              )}
        </span>
        {trailingIcon !== undefined ? (
          trailingIcon
        ) : (
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#202020]/55 dark:text-[#f5f5f7]/55 shrink-0 transition-transform duration-200 ${
              open ? 'rotate-180' : ''
            }`}
          />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="listbox"
            aria-label={ariaLabel}
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className={`absolute z-50 mt-1.5 ${
              fullWidth ? 'w-full min-w-[200px]' : 'min-w-[210px]'
            } bg-white dark:bg-[#232328] rounded-[20px] p-1.5 shadow-[0_14px_38px_-10px_rgba(32,32,32,0.18)] dark:shadow-[0_16px_42px_-10px_rgba(0,0,0,0.65)] will-change-transform ${
              align === 'right' ? 'right-0' : 'left-0'
            } ${menuClassName}`}
          >
            {searchable && (
              <div className="px-2 pb-1.5 pt-0.5">
                <div className="flex items-center gap-2 rounded-[14px] bg-[#f2f3f5] dark:bg-[#161619] px-3 h-9">
                  <Search className="w-3.5 h-3.5 text-[#202020]/45 dark:text-[#f5f5f7]/45 shrink-0" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleTriggerKeyDown}
                    placeholder={searchPlaceholder}
                    className="w-full bg-transparent text-xs font-medium text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/40 dark:placeholder:text-[#f5f5f7]/40 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="max-h-60 overflow-y-auto overscroll-contain no-scrollbar space-y-0.5">
              {filteredOptions.length === 0 ? (
                <p className="px-3 py-3 text-xs text-center text-[#202020]/50 dark:text-[#f5f5f7]/50">
                  Aucun résultat
                </p>
              ) : (
                filteredOptions.map((opt, idx) => {
                  const isSelected = opt.value === value;
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => {
                        onChange(opt.value);
                        setOpen(false);
                      }}
                      className={`w-full min-h-[40px] px-3 py-2 rounded-[14px] flex items-center justify-between gap-2.5 text-left transition-colors ${
                        isSelected
                          ? 'bg-[#202020] text-white dark:bg-[#c9f158] dark:text-[#141416]'
                          : isHighlighted
                            ? 'bg-[#f2f3f5] text-[#202020] dark:bg-[#2f2f35] dark:text-[#f5f5f7]'
                            : 'text-[#202020] dark:text-[#f5f5f7] hover:bg-[#f2f3f5] dark:hover:bg-[#2f2f35]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {opt.prefix && (
                          <span className="shrink-0">{opt.prefix}</span>
                        )}
                        <span className="min-w-0">
                          <span className="block text-xs sm:text-sm font-semibold truncate">
                            {opt.label}
                          </span>
                          {opt.description && (
                            <span
                              className={`block text-[11px] truncate ${
                                isSelected
                                  ? 'text-white/65 dark:text-[#141416]/70'
                                  : 'text-[#202020]/50 dark:text-[#f5f5f7]/50'
                              }`}
                            >
                              {opt.description}
                            </span>
                          )}
                        </span>
                      </span>

                      <span className="flex items-center gap-2 shrink-0">
                        {opt.trailing && (
                          <span
                            className={`text-xs font-semibold tabular-nums ${
                              isSelected
                                ? 'text-[#c9f158] dark:text-[#141416]'
                                : 'text-[#202020]/60 dark:text-[#f5f5f7]/60'
                            }`}
                          >
                            {opt.trailing}
                          </span>
                        )}
                        {isSelected && (
                          <Check className="w-3.5 h-3.5 text-[#c9f158] dark:text-[#141416]" />
                        )}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
