import React, { useState, useRef } from 'react';
import { compressImage } from '../utils/imageUtils';
import { motion } from 'motion/react';
import { Save, Upload, Image as ImageIcon, Link as LinkIcon, Trash2, AlertCircle } from 'lucide-react';
import { useTranslation } from '../context/LanguageContext';
import { Manga } from '../types';
import { PublisherCombobox } from './PublisherCombobox';
import { AuthorsInput } from './AuthorsInput';

interface AddViewProps {
  onSave: (mangaData: Partial<Manga>) => Promise<void>;
  onCancel: () => void;
  existingPublishers?: string[];
  existingAuthors?: string[];
}

export const AddView: React.FC<AddViewProps> = ({ 
  onSave, 
  onCancel, 
  existingPublishers = [],
  existingAuthors = [] 
}) => {
  const { t } = useTranslation();
  const [title, setTitle] = useState('');
  const [authors, setAuthors] = useState('');
  const [volumes, setVolumes] = useState<string>('1');
  const [readingYear, setReadingYear] = useState<string>(new Date().getFullYear().toString());
  const [score, setScore] = useState<number>(10);
  const [demography, setDemography] = useState<string>('Seinen');
  const [publisher, setPublisher] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [coverImage, setCoverImage] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressedDataUrl = await compressImage(file, 600, 900, 0.8);
        setCoverImage(compressedDataUrl);
      } catch (err) {
        console.error("Failed to compress image", err);
        const reader = new FileReader();
        reader.onloadend = () => {
          if (reader.result) {
            setCoverImage(reader.result as string);
          }
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setValidationError(t('titleRequired'));
      return;
    }
    if (!authors.trim()) {
      setValidationError(t('authorsRequired'));
      return;
    }
    if (!volumes || parseInt(volumes, 10) < 1) {
      setValidationError(t('volumesRequired'));
      return;
    }

    const yr = parseInt(readingYear, 10);
    const maxYear = new Date().getFullYear() + 10;
    if (!readingYear || readingYear.length !== 4 || isNaN(yr) || yr < 1900 || yr > maxYear) {
      setValidationError(t('invalidReadingYear'));
      return;
    }

    if (!publisher.trim()) {
      setValidationError(t('publisherRequired'));
      return;
    }

    setValidationError(null);
    setIsSaving(true);
    try {
      await onSave({
        title: title.trim(),
        authors: authors.trim(),
        volumes: parseInt(volumes, 10) || 1,
        readingYear: yr,
        score,
        demography: demography || 'Seinen',
        publisher: publisher.trim(),
        notes: notes.trim(),
        coverImage
      });
    } catch (err) {
      console.error('Failed to save manga:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, transform: 'translateY(10px)' }}
      animate={{ opacity: 1, transform: 'translateY(0px)' }}
      exit={{ opacity: 0, transform: 'translateY(-10px)' }}
      transition={{ duration: 0.5, ease: [0.5, 0, 0.25, 1] }}
      className="space-y-8 pb-24 text-[#fffcef]"
    >
      {/* Database-Consistent Section Header */}
      <div className="relative pb-6 mb-8 border-b border-[#fffcef]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex items-center sm:items-baseline gap-4">
            <h2 className="text-4xl sm:text-6xl md:text-7xl font-bold tracking-tight text-[#fffcef]">
              {t('addNewManga')}
            </h2>
            <span className="h-7 inline-flex items-center text-xs uppercase font-semibold tracking-wider text-[#fffcef] bg-[#fffcef]/15 px-2.5 rounded-none border border-[#fffcef]">
              {t('entrySingle')}
            </span>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-1.5 rounded-none border border-[#fffcef] bg-transparent text-[#fffcef] text-xs font-semibold uppercase tracking-[0.15em] hover:bg-[#fffcef]/20 transition-colors active:scale-95"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSaving}
              className="flex items-center gap-2 px-6 py-1.5 rounded-none bg-[#fffcef] text-[#f0867b] text-xs font-bold uppercase tracking-[0.15em] hover:bg-[#fffcef]/90 transition-all disabled:opacity-40 active:scale-95 border border-[#fffcef]"
            >
              <Save size={14} />
              <span>{isSaving ? t('saving') : t('saveEntry')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Validation Error Notice */}
      {validationError && (
        <div className="flex items-center gap-3 p-4 rounded-none bg-[#fffcef]/15 border border-[#fffcef] text-[#fffcef] text-xs font-mono">
          <AlertCircle size={16} className="shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Main Full Form Container */}
      <form id="add-manga-form" onSubmit={handleSubmit} className="space-y-10">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start">
          
          {/* Left Column: Cover Image Frame */}
          <div className="w-full lg:w-80 shrink-0 flex flex-col gap-4">
            <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80">
              {t('coverImage')}
            </label>

            <div className="relative aspect-[2/3] w-full bg-[#fffcef]/5 backdrop-blur-sm border border-[#fffcef] rounded-none flex flex-col items-center justify-center overflow-hidden group">
              {coverImage ? (
                <>
                  <img
                    src={coverImage}
                    alt="Cover preview"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-[#f0867b]/80 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-3 p-4">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] bg-[#fffcef] text-[#f0867b] border border-[#fffcef] px-4 py-2 rounded-none font-bold hover:bg-[#fffcef]/90 transition-colors"
                    >
                      <Upload size={14} /> {t('changeImage')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCoverImage('')}
                      className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] bg-transparent text-[#fffcef] border border-[#fffcef] px-4 py-2 rounded-none font-semibold hover:bg-[#fffcef]/20 transition-colors"
                    >
                      <Trash2 size={14} /> {t('remove')}
                    </button>
                  </div>
                </>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center justify-center p-6 text-center cursor-pointer hover:bg-[#fffcef]/10 w-full h-full transition-colors"
                >
                  <div className="p-4 rounded-none bg-transparent text-[#fffcef] mb-3 border border-[#fffcef]">
                    <ImageIcon size={32} strokeWidth={1.5} />
                  </div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#fffcef] mb-1">
                    {t('uploadCover')}
                  </p>
                  <p className="text-[11px] text-[#fffcef]/70 font-mono">
                    {t('clickOrDragDrop')}
                  </p>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
            />

            {/* URL Input Toggle */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => setShowUrlInput(!showUrlInput)}
                className="text-[11px] font-bold uppercase tracking-wider text-[#fffcef]/80 hover:text-[#fffcef] flex items-center gap-1.5 transition-colors"
              >
                <LinkIcon size={13} />
                {showUrlInput ? t('hideUrlInput') : t('pasteUrlDirectly')}
              </button>

              {showUrlInput && (
                <input
                  type="text"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  className="w-full bg-[#fffcef]/10 border border-[#fffcef] px-3.5 py-2 text-xs rounded-none focus:outline-none focus:border-[#fffcef] transition-colors text-[#fffcef] font-mono placeholder-[#fffcef]/40"
                  placeholder="https://image-link.com/cover.jpg"
                />
              )}
            </div>
          </div>

          {/* Right Column: Information Fields */}
          <div className="flex-1 w-full space-y-8">
            {/* Title */}
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-2">
                {t('title')} *
              </label>
              <input
                required
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-transparent border-b border-[#fffcef] pb-2 text-3xl sm:text-4xl md:text-5xl font-light focus:outline-none focus:border-[#fffcef] transition-colors placeholder-[#fffcef]/30 rounded-none text-[#fffcef] tracking-tighter"
                placeholder="..."
              />
            </div>

            {/* Authors */}
            <div>
              <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-2">
                {t('authors')} *
              </label>
              <AuthorsInput
                required
                value={authors}
                onChange={setAuthors}
                existingAuthors={existingAuthors}
              />
            </div>

            {/* Volumes / Reading Year / Score */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-2">
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-2">
                  {t('volumes')} *
                </label>
                <input
                  required
                  type="text"
                  inputMode="numeric"
                  value={volumes}
                  onChange={(e) => setVolumes(e.target.value.replace(/\D/g, ''))}
                  className="w-full bg-transparent border-b border-[#fffcef] pb-2 text-2xl font-light focus:outline-none focus:border-[#fffcef] transition-colors rounded-none tabular-nums text-[#fffcef]"
                  placeholder="22"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80">
                    {t('readingYear')} *
                  </label>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setReadingYear(new Date().getFullYear().toString())}
                    className="text-[10px] font-mono uppercase tracking-wider text-[#fffcef]/80 hover:text-[#fffcef] transition-colors cursor-pointer"
                  >
                    {t('currentYear')} ({new Date().getFullYear()})
                  </button>
                </div>
                <div className="relative flex items-center">
                  <input
                    required
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]{4}"
                    maxLength={4}
                    value={readingYear}
                    onChange={(e) => setReadingYear(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="w-full bg-transparent border-b border-[#fffcef] pb-2 pr-14 text-2xl font-light focus:outline-none focus:border-[#fffcef] transition-colors rounded-none tabular-nums text-[#fffcef] placeholder-[#fffcef]/40"
                    placeholder={new Date().getFullYear().toString()}
                  />
                  <div className="absolute right-0 bottom-2.5 flex items-center gap-1 text-[#fffcef]">
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => {
                        const current = parseInt(readingYear, 10) || new Date().getFullYear();
                        setReadingYear(Math.max(1900, current - 1).toString());
                      }}
                      className="w-6 h-6 flex items-center justify-center hover:bg-[#fffcef]/20 border border-[#fffcef] text-xs font-mono transition-colors"
                      title={t('previousYear')}
                    >
                      -
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => {
                        const current = parseInt(readingYear, 10) || new Date().getFullYear();
                        setReadingYear((current + 1).toString());
                      }}
                      className="w-6 h-6 flex items-center justify-center hover:bg-[#fffcef]/20 border border-[#fffcef] text-xs font-mono transition-colors"
                      title={t('nextYear')}
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="min-h-[18px] mt-1 text-[10px] font-mono text-[#fffcef]/80">
                  {readingYear.length === 4 ? (
                    <span className="text-[#fffcef] font-semibold">
                      ✓ {readingYear}
                    </span>
                  ) : (
                    <span>{t('yearFormatPrompt')}</span>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-2">
                  {t('score')} (0-10)
                </label>
                <select
                  value={score}
                  onChange={(e) => setScore(parseInt(e.target.value, 10))}
                  className="w-full bg-transparent border-b border-[#fffcef] pb-2 text-2xl font-light focus:outline-none focus:border-[#fffcef] transition-colors rounded-none appearance-none cursor-pointer text-[#fffcef]"
                >
                  {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                    <option key={n} value={n} className="bg-[#f0867b] text-[#fffcef] text-base">
                      {n} ★
                    </option>
                  ))}
                </select>
                <div className="min-h-[18px] mt-1" />
              </div>
            </div>

            {/* Demography / Publisher */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              <div>
                <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-2">
                  {t('demography')} *
                </label>
                <select
                  required
                  value={demography}
                  onChange={(e) => setDemography(e.target.value)}
                  className="w-full bg-transparent border-b border-[#fffcef] pb-2 text-2xl font-light focus:outline-none focus:border-[#fffcef] transition-colors rounded-none appearance-none cursor-pointer text-[#fffcef]"
                >
                  {['Seinen', 'Shonen', 'Shojo', 'Josei', 'Kodomo'].map((d) => (
                    <option key={d} value={d} className="bg-[#f0867b] text-[#fffcef] text-base">
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-2">
                  {t('publisher')} *
                </label>
                <PublisherCombobox
                  required
                  value={publisher}
                  onChange={setPublisher}
                  existingPublishers={existingPublishers}
                  placeholder="..."
                />
              </div>
            </div>

            {/* Curator Notes */}
            <div className="pt-2">
              <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-2">
                {t('curatorNotes')}
              </label>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-[#fffcef]/10 border border-[#fffcef] p-4 rounded-none text-sm font-sans text-[#fffcef] focus:outline-none focus:border-[#fffcef] transition-colors resize-none placeholder-[#fffcef]/50"
                placeholder={t('notesPlaceholder')}
              />
            </div>
          </div>
        </div>
      </form>
    </motion.div>
  );
};
