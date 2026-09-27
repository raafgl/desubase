import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Building2, ChevronDown, Check, Plus, X } from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';

interface PublisherComboboxProps {
  value: string;
  onChange: (value: string) => void;
  existingPublishers: string[];
  required?: boolean;
  placeholder?: string;
  id?: string;
}

export const PublisherCombobox: React.FC<PublisherComboboxProps> = ({
  value,
  onChange,
  existingPublishers = [],
  required = false,
  placeholder = '...',
  id
}) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Filtered publishers matching input
  const filteredPublishers = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return existingPublishers;
    return existingPublishers.filter((p) => p.toLowerCase().includes(q));
  }, [value, existingPublishers]);

  // Check if current value matches an existing publisher exactly (case-insensitive)
  const exactMatch = useMemo(() => {
    const trimmed = value.trim().toLowerCase();
    if (!trimmed) return null;
    return existingPublishers.find((p) => p.toLowerCase() === trimmed) || null;
  }, [value, existingPublishers]);

  const isCustomNew = value.trim().length > 0 && !exactMatch;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectPublisher = (pub: string) => {
    onChange(pub);
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(0);
      } else {
        const totalItems = (isCustomNew ? 1 : 0) + filteredPublishers.length;
        setHighlightedIndex((prev) => (prev + 1) % Math.max(totalItems, 1));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (isOpen) {
        const totalItems = (isCustomNew ? 1 : 0) + filteredPublishers.length;
        setHighlightedIndex((prev) => (prev - 1 + totalItems) % Math.max(totalItems, 1));
      }
    } else if (e.key === 'Enter') {
      if (isOpen) {
        e.preventDefault();
        if (isCustomNew && highlightedIndex === 0) {
          // Select custom new
          setIsOpen(false);
        } else {
          const pubIdx = isCustomNew ? highlightedIndex - 1 : highlightedIndex;
          if (pubIdx >= 0 && pubIdx < filteredPublishers.length) {
            handleSelectPublisher(filteredPublishers[pubIdx]);
          } else {
            setIsOpen(false);
          }
        }
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative flex items-center">
        <input
          ref={inputRef}
          id={id}
          required={required}
          type="text"
          value={value}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            if (!isOpen) setIsOpen(true);
            setHighlightedIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          className="w-full bg-transparent border-b border-neutral-300 dark:border-neutral-700 pb-2 pr-16 text-xl sm:text-2xl font-light focus:outline-none focus:border-red-600 dark:focus:border-red-500 transition-colors rounded-none text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500"
          placeholder={placeholder}
        />

        <div className="absolute right-0 bottom-2.5 flex items-center gap-1.5 text-neutral-400">
          {value && (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => {
                onChange('');
                inputRef.current?.focus();
              }}
              className="p-1 hover:text-neutral-900 dark:hover:text-white transition-colors"
              title={t('clear')}
            >
              <X size={15} />
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            onClick={() => {
              setIsOpen(!isOpen);
              inputRef.current?.focus();
            }}
            className="p-1 hover:text-red-600 dark:hover:text-red-400 transition-colors"
            title={t('togglePublishersList')}
          >
            <ChevronDown
              size={17}
              className={`transition-transform duration-200 ${isOpen ? 'rotate-180 text-red-600 dark:text-red-500' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Status indicator below input */}
      <div className="flex items-center justify-between min-h-[18px] mt-1 text-[11px] font-mono">
        {exactMatch ? (
          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
            <Check size={12} strokeWidth={2.5} />
            {t('existingPublisher')} ({t('inCollection')})
          </span>
        ) : isCustomNew ? (
          <span className="inline-flex items-center gap-1 text-purple-600 dark:text-purple-400 font-medium">
            <Plus size={12} strokeWidth={2.5} />
            {t('newPublisher')}
          </span>
        ) : (
          <span className="text-neutral-400 dark:text-neutral-500 text-[10px]">
            {existingPublishers.length > 0
              ? `${existingPublishers.length} ${t('distinctPublishers')}`
              : t('selectOrTypePublisher')}
          </span>
        )}
      </div>

      {/* Autocomplete Dropdown */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1 max-h-64 overflow-y-auto bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-700 shadow-2xl rounded-none divide-y divide-neutral-200 dark:divide-neutral-800">
          {/* Option: Add as New Publisher if text doesn't match an existing one */}
          {isCustomNew && (
            <div
              onClick={() => {
                setIsOpen(false);
              }}
              className={`p-3 cursor-pointer flex items-center justify-between gap-2 bg-purple-500/10 hover:bg-purple-500/20 text-purple-700 dark:text-purple-300 transition-colors ${
                highlightedIndex === 0 ? 'ring-1 ring-inset ring-purple-500' : ''
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-1 border border-purple-500/30 bg-purple-500/20 shrink-0">
                  <Plus size={14} className="text-purple-600 dark:text-purple-400" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-mono font-bold truncate">
                    {t('addNewPublisherPrompt')}: &quot;{value.trim()}&quot;
                  </p>
                  <p className="text-[10px] font-mono text-purple-600 dark:text-purple-400 opacity-80">
                    {t('newPublisher')}
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-1.5 py-0.5 border border-purple-500/30 shrink-0">
                + {t('newTag')}
              </span>
            </div>
          )}

          {/* List of matching existing publishers */}
          {filteredPublishers.length > 0 ? (
            filteredPublishers.map((pub, idx) => {
              const itemIdx = isCustomNew ? idx + 1 : idx;
              const isSelected = pub.toLowerCase() === value.trim().toLowerCase();
              const isHighlighted = highlightedIndex === itemIdx;

              return (
                <div
                  key={pub}
                  onClick={() => handleSelectPublisher(pub)}
                  className={`p-2.5 sm:p-3 cursor-pointer flex items-center justify-between gap-3 text-neutral-900 dark:text-neutral-100 transition-colors ${
                    isSelected
                      ? 'bg-neutral-100 dark:bg-neutral-900 font-semibold'
                      : isHighlighted
                      ? 'bg-neutral-100 dark:bg-neutral-800'
                      : 'hover:bg-neutral-50 dark:hover:bg-neutral-900/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Building2
                      size={15}
                      className={isSelected ? 'text-red-600 dark:text-red-500' : 'text-neutral-400'}
                    />
                    <span className="text-sm font-sans truncate">{pub}</span>
                  </div>

                  {isSelected && (
                    <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1 shrink-0 font-bold">
                      <Check size={12} strokeWidth={2.5} />
                      {t('inCollection')}
                    </span>
                  )}
                </div>
              );
            })
          ) : (
            !isCustomNew && (
              <div className="p-4 text-center text-xs font-mono text-neutral-500 dark:text-neutral-400">
                {t('noPublishersFound')}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};
