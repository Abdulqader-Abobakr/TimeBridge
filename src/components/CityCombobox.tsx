import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { CITIES_DATABASE, getCityById, searchCities } from '../data/cities';
import { CityInfo, Language } from '../types';

interface CityComboboxProps {
  value: string;
  onChange: (cityId: string) => void;
  language: Language;
  placeholder?: string;
  disabledCityIds?: string[];
  className?: string;
  size?: 'sm' | 'md';
}

export const CityCombobox: React.FC<CityComboboxProps> = ({
  value,
  onChange,
  language,
  placeholder,
  disabledCityIds = [],
  className = '',
  size = 'md',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const isAr = language === 'ar';
  const selectedCity: CityInfo = useMemo(() => getCityById(value), [value]);

  const results = useMemo(() => {
    return searchCities(query);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleToggle = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) {
        setQuery('');
        setTimeout(() => inputRef.current?.focus(), 20);
      }
      return next;
    });
  };

  const handleSelect = (cityId: string) => {
    onChange(cityId);
    setOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={handleToggle}
        className={`w-full flex items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-cyan-500/60 text-slate-900 dark:text-white transition cursor-pointer ${
          size === 'sm' ? 'px-2.5 py-1.5 text-xs' : 'px-3.5 py-2.5 text-sm'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className={size === 'sm' ? 'text-base' : 'text-lg'}>
            {selectedCity.flag}
          </span>
          <div className="truncate text-start">
            <span className="font-bold">
              {isAr ? selectedCity.nameAr : selectedCity.nameEn}
            </span>
            <span className="text-slate-400 dark:text-slate-500 mx-1">•</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {isAr ? selectedCity.countryAr : selectedCity.countryEn}
            </span>
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
            open ? 'rotate-180 text-cyan-500' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute z-50 mt-1.5 w-full min-w-[270px] rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden animate-modal">
          <div className="p-2 border-b border-slate-100 dark:border-slate-800">
            <div className="relative">
              <Search
                className={`w-4 h-4 text-slate-400 absolute top-2.5 ${
                  isAr ? 'right-3' : 'left-3'
                }`}
              />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  placeholder ||
                  (isAr
                    ? 'ابحث عن مدينة أو دولة...'
                    : 'Search city or country...')
                }
                className={`w-full py-1.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 ${
                  isAr ? 'pr-8 pl-3' : 'pl-8 pr-3'
                }`}
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
            {results.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                {isAr ? 'لا توجد مدينة مطابقة' : 'No matching cities'}
              </div>
            ) : (
              results.map((city) => {
                const isSelected = city.id === value;
                const isDisabled =
                  disabledCityIds.includes(city.id) && !isSelected;

                return (
                  <button
                    key={city.id}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => handleSelect(city.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition text-start ${
                      isSelected
                        ? 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 font-bold'
                        : isDisabled
                        ? 'opacity-40 cursor-not-allowed text-slate-400'
                        : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-base">{city.flag}</span>
                      <div className="truncate">
                        <div className="font-bold truncate">
                          {isAr ? city.nameAr : city.nameEn}{' '}
                          <span className="font-normal text-slate-500 dark:text-slate-400">
                            ({isAr ? city.countryAr : city.countryEn})
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 truncate">
                          {city.timezone}
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <Check className="w-4 h-4 text-cyan-500 shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
