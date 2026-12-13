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
          className="w-full bg-transparent border-b border-[#fffcef] pb-2 pr-16 text-xl sm:text-2xl font-light focus:outline-none focus:border-[#fffcef] transition-colors rounded-none text-[#fffcef] placeholder-[#fffcef]/40"
          placeholder={placeholder}
        />

        <div className="absolute right-0 bottom-2.5 flex items-center gap-1.5 text-[#fffcef]">
          {value && (
            <button
              type="button"
              tabIndex={-1}
              onClick={() => {
                onChange('');
                inputRef.current?.focus();
              }}
              className="p-1 hover:opacity-75 transition-opacity"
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
            className="p-1 hover:opacity-75 transition-opacity"
            title={t('togglePublishersList')}
          >
            <ChevronDown
              size={17}
              className={`transition-transform duration-200 text-[#fffcef] ${isOpen ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Status indicator below input */}
      <div className="flex items-center justify-between min-h-[18px] mt-1 text-[11px] font-mono">
        {exactMatch ? (
          <span className="inline-flex items-center gap-1 text-[#fffcef] font-medium">
            <Check size={12} strokeWidth={2.5} />
            {t('existingPublisher')} ({t('inCollection')})
          </span>
        ) : isCustomNew ? (
          <span className="inline-flex items-center gap-1 text-[#fffcef] font-medium">
            <Plus size={12} strokeWidth={2.5} />
            {t('newPublisher')}
          </span>
        ) : (
          <span className="text-[#fffcef]/70 text-[10px]">
            {existingPublishers.length > 0
              ? `${existingPublishers.length} ${t('distinctPublishers')}`
              : t('selectOrTypePublisher')}
          </span>
        )}
      </div>

      {/* Autocomplete Dropdown */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1 max-h-64 overflow-y-auto bg-neutral-900/95 backdrop-blur-xl border border-[#fffcef] shadow-2xl rounded-none divide-y divide-[#fffcef]/20 text-[#fffcef]">
          {/* Option: Add as New Publisher if text doesn't match an existing one */}
          {isCustomNew && (
            <div
              onClick={() => {
                setIsOpen(false);
              }}
              className={`p-3 cursor-pointer flex items-center justify-between gap-2 bg-[#fffcef]/15 hover:bg-[#fffcef]/25 text-[#fffcef] transition-colors ${
                highlightedIndex === 0 ? 'ring-1 ring-inset ring-[#fffcef]' : ''
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="p-1 border border-[#fffcef]/40 bg-[#fffcef]/20 shrink-0">
                  <Plus size={14} className="text-[#fffcef]" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-mono font-bold truncate">
                    {t('addNewPublisherPrompt')}: &quot;{value.trim()}&quot;
                  </p>
                  <p className="text-[10px] font-mono text-[#fffcef]/80">
                    {t('newPublisher')}
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-1.5 py-0.5 border border-[#fffcef]/40 shrink-0">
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
                  className={`p-2.5 sm:p-3 cursor-pointer flex items-center justify-between gap-3 text-[#fffcef] transition-colors ${
                    isSelected
                      ? 'bg-[#fffcef]/25 font-bold'
                      : isHighlighted
                      ? 'bg-[#fffcef]/15'
                      : 'hover:bg-[#fffcef]/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Building2
                      size={15}
                      className="text-[#fffcef]"
                    />
                    <span className="text-sm font-sans truncate">{pub}</span>
                  </div>

                  {isSelected && (
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#fffcef] flex items-center gap-1 shrink-0 font-bold">
                      <Check size={12} strokeWidth={2.5} />
                      {t('inCollection')}
                    </span>
                  )}
                </div>
              );
            })
          ) : (
            !isCustomNew && (
              <div className="p-4 text-center text-xs font-mono text-[#fffcef]/70">
                {t('noPublishersFound')}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};
