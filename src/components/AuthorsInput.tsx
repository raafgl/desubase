import React, { useState, useRef, useEffect, useMemo } from 'react';
import { User, ChevronDown, Check, Plus, X } from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';

interface AuthorsInputProps {
  value: string;
  onChange: (value: string) => void;
  existingAuthors: string[];
  required?: boolean;
  id?: string;
}

// Split comma, semicolon, slash, ampersand, or natural conjunctions (' y ', ' e ', ' and ') into trimmed unique list
export function parseAuthorsString(str: string): string[] {
  if (!str) return [];
  return str
    .split(/(?:[,;\/&]|\s+(?:y|e|and|&)\s+)/i)
    .map((s) => s.trim())
    .filter(Boolean);
}

export const AuthorsInput: React.FC<AuthorsInputProps> = ({
  value,
  onChange,
  existingAuthors = [],
  required = false,
  id
}) => {
  const { t } = useTranslation();
  const [inputValue, setInputValue] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Parse current authors into array of tags
  const authorsList = useMemo(() => parseAuthorsString(value), [value]);

  // Set of authors already added (lowercase for quick case-insensitive comparison)
  const addedSetLower = useMemo(
    () => new Set(authorsList.map((a) => a.toLowerCase())),
    [authorsList]
  );

  // Authors matching the current input that are not yet added
  const matchingAuthors = useMemo(() => {
    const q = inputValue.trim().toLowerCase();
    if (!q) {
      return existingAuthors.filter((a) => !addedSetLower.has(a.toLowerCase()));
    }
    return existingAuthors.filter(
      (a) => a.toLowerCase().includes(q) && !addedSetLower.has(a.toLowerCase())
    );
  }, [inputValue, existingAuthors, addedSetLower]);

  // Check if current typed input is a brand new author (not in existing list and not empty)
  const isCustomNew = useMemo(() => {
    const trimmed = inputValue.trim().toLowerCase();
    if (!trimmed) return false;
    return !existingAuthors.some((a) => a.toLowerCase() === trimmed);
  }, [inputValue, existingAuthors]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        if (inputValue.trim()) {
          commitAuthor(inputValue.trim());
        }
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [inputValue, authorsList]);

  // Helper to commit an author to the list
  const commitAuthor = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;

    // Split if someone pasted or entered multiple comma-separated names
    const newItems = parseAuthorsString(trimmed);
    const updated = [...authorsList];

    newItems.forEach((item) => {
      if (!updated.some((a) => a.toLowerCase() === item.toLowerCase())) {
        updated.push(item);
      }
    });

    onChange(updated.join(', '));
    setInputValue('');
    setHighlightedIndex(-1);
  };

  const removeAuthor = (indexToRemove: number) => {
    const updated = authorsList.filter((_, idx) => idx !== indexToRemove);
    onChange(updated.join(', '));
    inputRef.current?.focus();
  };

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === ',' || e.key === ';') {
      e.preventDefault();
      if (inputValue.trim()) {
        commitAuthor(inputValue.trim());
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (isOpen) {
        if (isCustomNew && highlightedIndex === 0) {
          commitAuthor(inputValue.trim());
          setIsOpen(false);
        } else {
          const itemIdx = isCustomNew ? highlightedIndex - 1 : highlightedIndex;
          if (itemIdx >= 0 && itemIdx < matchingAuthors.length) {
            commitAuthor(matchingAuthors[itemIdx]);
            setIsOpen(false);
          } else if (inputValue.trim()) {
            commitAuthor(inputValue.trim());
            setIsOpen(false);
          }
        }
      } else if (inputValue.trim()) {
        commitAuthor(inputValue.trim());
      }
      return;
    }

    if (e.key === 'Backspace' && !inputValue && authorsList.length > 0) {
      removeAuthor(authorsList.length - 1);
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
        setHighlightedIndex(0);
      } else {
        const totalItems = (isCustomNew ? 1 : 0) + matchingAuthors.length;
        setHighlightedIndex((prev) => (prev + 1) % Math.max(totalItems, 1));
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (isOpen) {
        const totalItems = (isCustomNew ? 1 : 0) + matchingAuthors.length;
        setHighlightedIndex((prev) => (prev - 1 + totalItems) % Math.max(totalItems, 1));
      }
      return;
    }

    if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  // Handle paste with multiple authors
  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pastedText = e.clipboardData.getData('text');
    if (pastedText && (pastedText.includes(',') || pastedText.includes(';') || /\s+(?:y|e|and|&)\s+/i.test(pastedText))) {
      e.preventDefault();
      commitAuthor(pastedText);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      {/* Clean TAGS / CHIPS INPUT CONTAINER */}
      <div
        onClick={() => inputRef.current?.focus()}
        className="relative min-h-[44px] flex flex-wrap items-center gap-2 border-b border-[#fffcef] pb-2 cursor-text focus-within:border-[#fffcef] transition-colors pr-14"
      >
        {/* Author Tags */}
        {authorsList.map((author, index) => {
          return (
            <span
              key={`${author}-${index}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-medium tracking-tight bg-[#fffcef]/15 border border-[#fffcef] text-[#fffcef] group transition-all"
            >
              <User
                size={12}
                className="text-[#fffcef]"
              />
              <span className="max-w-[200px] truncate">{author}</span>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation();
                  removeAuthor(index);
                }}
                className="text-[#fffcef]/70 hover:text-[#fffcef] hover:bg-[#fffcef]/20 transition-colors p-0.5 ml-0.5 cursor-pointer"
                title={`${t('delete')} ${author}`}
              >
                <X size={12} />
              </button>
            </span>
          );
        })}

        {/* Inline Typing Input */}
        <div className="flex-1 min-w-[120px] flex items-center">
          <input
            ref={inputRef}
            id={id}
            required={required && authorsList.length === 0}
            type="text"
            value={inputValue}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              const val = e.target.value;
              if (val.includes(',') || val.includes(';') || /\s+(?:y|e|and|&)\s+/i.test(val)) {
                commitAuthor(val);
              } else {
                setInputValue(val);
                if (!isOpen) setIsOpen(true);
                setHighlightedIndex(-1);
              }
            }}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            autoComplete="off"
            className="w-full bg-transparent text-sm sm:text-base font-sans text-[#fffcef] placeholder-[#fffcef]/40 focus:outline-none"
            placeholder={authorsList.length === 0 ? '...' : ''}
          />
        </div>

        {/* Right Controls: Clear & Toggle Dropdown */}
        <div className="absolute right-0 bottom-2.5 flex items-center gap-1 text-[#fffcef]">
          {(authorsList.length > 0 || inputValue) && (
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                setInputValue('');
                inputRef.current?.focus();
              }}
              className="p-1 hover:opacity-75 transition-opacity cursor-pointer"
              title={t('clear')}
            >
              <X size={15} />
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation();
              setIsOpen(!isOpen);
              inputRef.current?.focus();
            }}
            className="p-1 hover:opacity-75 transition-opacity cursor-pointer"
            title={t('toggleAuthorsList')}
          >
            <ChevronDown
              size={17}
              className={`transition-transform duration-200 text-[#fffcef] ${
                isOpen ? 'rotate-180' : ''
              }`}
            />
          </button>
        </div>
      </div>

      {/* Autocomplete Dropdown */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1 max-h-64 overflow-y-auto bg-neutral-900/95 backdrop-blur-xl border border-[#fffcef] shadow-2xl rounded-none divide-y divide-[#fffcef]/20 text-[#fffcef]">
          {/* Option: Add as New Author if text doesn't match an existing one */}
          {isCustomNew && (
            <div
              onClick={() => {
                commitAuthor(inputValue);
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
                    {t('addNewAuthorPrompt')}: &quot;{inputValue.trim()}&quot;
                  </p>
                </div>
              </div>
              <span className="text-[10px] font-mono uppercase tracking-wider font-bold px-1.5 py-0.5 border border-[#fffcef]/40 shrink-0">
                + {t('newTag')}
              </span>
            </div>
          )}

          {/* List of matching existing authors from the collection */}
          {matchingAuthors.length > 0 ? (
            matchingAuthors.map((author, idx) => {
              const itemIdx = isCustomNew ? idx + 1 : idx;
              const isHighlighted = highlightedIndex === itemIdx;

              return (
                <div
                  key={author}
                  onClick={() => {
                    commitAuthor(author);
                    setIsOpen(false);
                  }}
                  className={`p-2.5 sm:p-3 cursor-pointer flex items-center justify-between gap-3 text-[#fffcef] transition-colors ${
                    isHighlighted
                      ? 'bg-[#fffcef]/25 font-bold'
                      : 'hover:bg-[#fffcef]/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <User size={15} className="text-[#fffcef] shrink-0" />
                    <span className="text-sm font-sans truncate">{author}</span>
                  </div>

                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#fffcef]/80 flex items-center gap-1 shrink-0 font-bold">
                    <Check size={12} strokeWidth={2.5} className="text-[#fffcef]" />
                    {t('authorInCollection')}
                  </span>
                </div>
              );
            })
          ) : (
            !isCustomNew && (
              <div className="p-4 text-center text-xs font-mono text-[#fffcef]/70">
                {t('noAuthorsFound')}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
};
