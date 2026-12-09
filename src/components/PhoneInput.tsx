import React, { useMemo } from 'react';
import { Dropdown, DropdownOption } from './Dropdown';

export interface CountryDialCode {
  iso: string;
  name: string;
  dialCode: string;
  flag: string;
  placeholder: string;
}

export const COUNTRY_DIAL_CODES: CountryDialCode[] = [
  {
    iso: 'CD',
    name: 'RD Congo',
    dialCode: '+243',
    flag: '🇨🇩',
    placeholder: '81 452 1908',
  },
  {
    iso: 'CG',
    name: 'Congo-Brazzaville',
    dialCode: '+242',
    flag: '🇨🇬',
    placeholder: '06 612 3456',
  },
  {
    iso: 'RW',
    name: 'Rwanda',
    dialCode: '+250',
    flag: '🇷🇼',
    placeholder: '78 123 4567',
  },
  {
    iso: 'BI',
    name: 'Burundi',
    dialCode: '+257',
    flag: '🇧🇮',
    placeholder: '79 123 456',
  },
  {
    iso: 'UG',
    name: 'Ouganda',
    dialCode: '+256',
    flag: '🇺🇬',
    placeholder: '77 123 4567',
  },
  {
    iso: 'KE',
    name: 'Kenya',
    dialCode: '+254',
    flag: '🇰🇪',
    placeholder: '712 345 678',
  },
  {
    iso: 'TZ',
    name: 'Tanzanie',
    dialCode: '+255',
    flag: '🇹🇿',
    placeholder: '712 345 678',
  },
  {
    iso: 'AO',
    name: 'Angola',
    dialCode: '+244',
    flag: '🇦🇴',
    placeholder: '923 123 456',
  },
  {
    iso: 'ZM',
    name: 'Zambie',
    dialCode: '+260',
    flag: '🇿🇲',
    placeholder: '97 123 4567',
  },
  {
    iso: 'ZA',
    name: 'Afrique du Sud',
    dialCode: '+27',
    flag: '🇿🇦',
    placeholder: '82 123 4567',
  },
  {
    iso: 'CI',
    name: 'Côte d’Ivoire',
    dialCode: '+225',
    flag: '🇨🇮',
    placeholder: '07 12 34 56 78',
  },
  {
    iso: 'SN',
    name: 'Sénégal',
    dialCode: '+221',
    flag: '🇸🇳',
    placeholder: '77 123 45 67',
  },
  {
    iso: 'CM',
    name: 'Cameroun',
    dialCode: '+237',
    flag: '🇨🇲',
    placeholder: '6 71 23 45 67',
  },
  {
    iso: 'GA',
    name: 'Gabon',
    dialCode: '+241',
    flag: '🇬🇦',
    placeholder: '07 12 34 56',
  },
  {
    iso: 'FR',
    name: 'France',
    dialCode: '+33',
    flag: '🇫🇷',
    placeholder: '6 12 34 56 78',
  },
  {
    iso: 'BE',
    name: 'Belgique',
    dialCode: '+32',
    flag: '🇧🇪',
    placeholder: '470 12 34 56',
  },
  {
    iso: 'CH',
    name: 'Suisse',
    dialCode: '+41',
    flag: '🇨🇭',
    placeholder: '79 123 45 67',
  },
  {
    iso: 'CA',
    name: 'Canada',
    dialCode: '+1',
    flag: '🇨🇦',
    placeholder: '514 123 4567',
  },
  {
    iso: 'US',
    name: 'États-Unis',
    dialCode: '+1',
    flag: '🇺🇸',
    placeholder: '202 555 0143',
  },
  {
    iso: 'GB',
    name: 'Royaume-Uni',
    dialCode: '+44',
    flag: '🇬🇧',
    placeholder: '7700 900123',
  },
];

const SORTED_BY_CODE_LEN = [...COUNTRY_DIAL_CODES].sort(
  (a, b) => b.dialCode.length - a.dialCode.length
);

export function normalizePhoneForMatch(phone: string): string {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.length === 10 && digits.startsWith('0')) {
    return `243${digits.slice(1)}`;
  }
  return digits;
}

export function splitPhoneValue(
  rawValue: string,
  fallbackIso = 'CD'
): { country: CountryDialCode; localNumber: string } {
  const trimmed = rawValue.trim();
  const fallback =
    COUNTRY_DIAL_CODES.find((c) => c.iso === fallbackIso) ??
    COUNTRY_DIAL_CODES[0];

  if (!trimmed) {
    return { country: fallback, localNumber: '' };
  }

  if (trimmed.startsWith('+')) {
    const matched = SORTED_BY_CODE_LEN.find((c) =>
      trimmed.startsWith(c.dialCode)
    );
    if (matched) {
      return {
        country: matched,
        localNumber: trimmed.slice(matched.dialCode.length).trimStart(),
      };
    }
  }

  return { country: fallback, localNumber: trimmed };
}

interface PhoneInputProps {
  value: string;
  onChange: (fullPhone: string) => void;
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  tone?: 'canvas' | 'white';
  id?: string;
  name?: string;
  autoComplete?: string;
  autoFocus?: boolean;
}

export const PhoneInput: React.FC<PhoneInputProps> = ({
  value,
  onChange,
  label,
  placeholder,
  required = false,
  disabled = false,
  tone = 'canvas',
  id,
  name = 'tel',
  autoComplete = 'tel',
  autoFocus = false,
}) => {
  const { country, localNumber } = useMemo(
    () => splitPhoneValue(value, 'CD'),
    [value]
  );

  const countryOptions: DropdownOption<string>[] = useMemo(
    () =>
      COUNTRY_DIAL_CODES.map((c) => ({
        value: c.iso,
        label: c.name,
        prefix: (
          <span className="text-base leading-none" aria-hidden="true">
            {c.flag}
          </span>
        ),
        trailing: c.dialCode,
        searchText: `${c.iso} ${c.dialCode} ${c.name}`,
      })),
    []
  );

  const handleCountryChange = (iso: string) => {
    const next =
      COUNTRY_DIAL_CODES.find((c) => c.iso === iso) ?? COUNTRY_DIAL_CODES[0];
    const cleanLocal = localNumber.trim();
    onChange(cleanLocal ? `${next.dialCode} ${cleanLocal}` : `${next.dialCode} `);
  };

  const handleLocalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // Allow pasting full international numbers starting with '+'
    if (raw.trim().startsWith('+')) {
      const parsed = splitPhoneValue(raw, country.iso);
      onChange(
        parsed.localNumber
          ? `${parsed.country.dialCode} ${parsed.localNumber}`
          : `${parsed.country.dialCode} `
      );
      return;
    }

    const sanitized = raw.replace(/[^\d\s-]/g, '');
    onChange(
      sanitized.trim()
        ? `${country.dialCode} ${sanitized}`
        : ''
    );
  };

  const containerTone =
    tone === 'white'
      ? 'bg-white dark:bg-[#1c1c1f]'
      : 'bg-[#f2f3f5] dark:bg-[#252529]';

  return (
    <div>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-semibold text-[#202020]/70 dark:text-[#f5f5f7]/70 mb-1.5"
        >
          {label}
        </label>
      )}
      <div
        className={`rounded-[18px] ${containerTone} px-2 py-1.5 flex items-center gap-2 focus-within:ring-2 focus-within:ring-[#202020]/15 dark:focus-within:ring-[#c9f158]/35 transition-shadow`}
      >
        <Dropdown
          value={country.iso}
          options={countryOptions}
          onChange={handleCountryChange}
          disabled={disabled}
          searchable
          searchPlaceholder="Pays ou indicatif (+243)..."
          ariaLabel="Indicatif pays"
          tone="white"
          size="sm"
          triggerClassName="h-9 px-2.5 rounded-[13px] shrink-0"
          menuClassName="w-[265px]"
          renderValue={() => (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <span className="text-sm leading-none" aria-hidden="true">
                {country.flag}
              </span>
              <span className="text-xs font-bold text-[#202020] dark:text-[#f5f5f7]">
                {country.dialCode}
              </span>
            </span>
          )}
        />

        <input
          id={id}
          name={name}
          type="tel"
          inputMode="tel"
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          required={required}
          disabled={disabled}
          value={localNumber}
          onChange={handleLocalChange}
          placeholder={placeholder ?? country.placeholder}
          className="w-full min-w-0 bg-transparent pr-2 py-2 text-sm font-semibold tabular-nums text-[#202020] dark:text-[#f5f5f7] placeholder:text-[#202020]/35 dark:placeholder:text-[#f5f5f7]/35 focus:outline-none disabled:opacity-50"
        />
      </div>
    </div>
  );
};
