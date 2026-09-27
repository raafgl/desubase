import { useTranslation } from "../context/LanguageContext";
import { compressImage } from '../utils/imageUtils';
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Manga } from '../types';
import { X, Save, Upload, Image as ImageIcon, Link as LinkIcon, Trash2, AlertCircle } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { PublisherCombobox } from './PublisherCombobox';
import { AuthorsInput } from './AuthorsInput';

interface AddEditModalProps {
  manga?: Manga | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (manga: Partial<Manga>) => Promise<void>;
  existingPublishers?: string[];
  existingAuthors?: string[];
}

export const AddEditModal: React.FC<AddEditModalProps> = ({
  manga,
  isOpen,
  onClose,
  onSave,
  existingPublishers = [],
  existingAuthors = []
}) => {
  const modalRef = useFocusTrap(isOpen);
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

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', handleKeyDown);

      if (manga) {
        setTitle(manga.title || '');
        setAuthors(manga.authors || '');
        setVolumes((manga.volumes || 1).toString());
        setReadingYear((manga.readingYear || new Date().getFullYear()).toString());
        setScore(manga.score !== undefined ? manga.score : 10);
        setDemography(manga.demography || 'Seinen');
        setPublisher(manga.publisher || '');
        setNotes(manga.notes || '');
        setCoverImage(manga.coverImage || '');
      } else {
        setTitle('');
        setAuthors('');
        setVolumes('1');
        setReadingYear(new Date().getFullYear().toString());
        setScore(10);
        setDemography('Seinen');
        setPublisher('');
        setNotes('');
        setCoverImage('');
      }
      setValidationError(null);
      setShowUrlInput(false);

      return () => {
        document.body.style.overflow = 'unset';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = 'unset';
    }
  }, [isOpen, manga, onClose]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressedDataUrl = await compressImage(file, 600, 900, 0.8);
        setCoverImage(compressedDataUrl);
      } catch (err) {
        console.error("Failed to compress image", err);
        // Fallback to basic file reader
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
        id: manga?.id,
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
      onClose();
    } catch (err) {
      console.error('Failed to save manga:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 md:p-10 bg-black/60 dark:bg-black/80 backdrop-blur-md overflow-y-auto"
          onClick={onClose}
        >
          <motion.div
            ref={modalRef}
            initial={{ opacity: 0, scale: 0.97, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 12 }}
            transition={{ duration: 0.35, ease: [0.5, 0, 0.25, 1] }}
            className="w-full max-w-5xl bg-[#F5F5F3] dark:bg-[#0C0C0C] shadow-2xl border border-neutral-300 dark:border-neutral-800 rounded-none flex flex-col my-auto relative overflow-hidden max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Top Bar */}
            <div className="h-12 border-b border-neutral-300 dark:border-neutral-800 px-6 sm:px-8 flex items-center justify-between bg-[#EBEBE9]/60 dark:bg-[#121212]/60 backdrop-blur shrink-0">
              <span className="text-xs font-bold uppercase tracking-[0.15em] text-neutral-900 dark:text-neutral-100">
                {manga ? t('editEntry') : t('addNewManga')}
              </span>

              <button
                type="button"
                onClick={onClose}
                className="w-7 h-7 flex items-center justify-center border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-600 dark:text-neutral-300 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors active:scale-95"
                aria-label={t('close')}
              >
                <X size={14} />
              </button>
            </div>

            {/* Scrollable Modal Body */}
            <div 
              data-lenis-prevent 
              className="flex-1 overflow-y-auto overscroll-contain min-h-0 p-6 sm:p-10 space-y-8"
            >
              {/* Database-Consistent Section Header */}
              <div className="relative pb-6 border-b border-neutral-300 dark:border-neutral-800">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="flex items-center sm:items-baseline gap-4">
                    <h2 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
                      {manga ? t('editEntry') : t('addNewManga')}
                    </h2>
                    <span className="h-7 inline-flex items-center text-xs uppercase font-semibold tracking-wider text-red-600 dark:text-red-500 bg-red-500/10 px-2.5 rounded-none border border-red-500/20">
                      {t('entrySingle')}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-5 py-1.5 rounded-none border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-200 text-xs font-semibold uppercase tracking-[0.15em] hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors active:scale-95"
                    >
                      {t('cancel')}
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSaving}
                      className="flex items-center gap-2 px-6 py-1.5 rounded-none bg-red-600 dark:bg-red-500 text-white dark:text-neutral-950 text-xs font-semibold uppercase tracking-[0.15em] hover:opacity-90 transition-opacity disabled:opacity-40 active:scale-95 border border-red-600 dark:border-red-500"
                    >
                      <Save size={14} />
                      <span>{isSaving ? t('saving') : t('saveEntry')}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Validation Error Notice */}
              {validationError && (
                <div className="flex items-center gap-3 p-4 rounded-none bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-mono">
                  <AlertCircle size={16} className="shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}

              {/* Form Content - directly positioned on modal canvas without container box or bottom buttons */}
              <form onSubmit={handleSubmit} className="w-full">
                <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start">
                  
                  {/* Left Column: Cover Image Frame */}
                  <div className="w-full lg:w-72 shrink-0 flex flex-col gap-4">
                    <label className="block text-[10px] font-mono uppercase tracking-[0.2em] opacity-40">
                      {t('coverImage')}
                    </label>

                    <div className="relative aspect-[2/3] w-full bg-[#EBEBE9] dark:bg-[#1A1A1A] border border-neutral-300 dark:border-neutral-800 rounded-none flex flex-col items-center justify-center overflow-hidden group">
                      {coverImage ? (
                        <>
                          <img
                            src={coverImage}
                            alt="Cover preview"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-3 p-4">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] bg-white text-neutral-900 px-4 py-2 rounded-none font-semibold hover:bg-neutral-200 transition-colors"
                            >
                              <Upload size={14} /> {t('changeImage')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setCoverImage('')}
                              className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] bg-red-600 text-white px-4 py-2 rounded-none font-semibold hover:bg-red-700 transition-colors"
                            >
                              <Trash2 size={14} /> {t('remove')}
                            </button>
                          </div>
                        </>
                      ) : (
                        <div
                          onClick={() => fileInputRef.current?.click()}
                          className="flex flex-col items-center justify-center p-6 text-center cursor-pointer hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 w-full h-full transition-colors"
                        >
                          <div className="p-4 rounded-none bg-white dark:bg-neutral-900 text-neutral-400 mb-3 border border-neutral-300 dark:border-neutral-800">
                            <ImageIcon size={32} strokeWidth={1.5} />
                          </div>
                          <p className="text-xs font-bold uppercase tracking-wider text-neutral-800 dark:text-neutral-200 mb-1">
                            {t('uploadCover')}
                          </p>
                          <p className="text-[11px] text-neutral-400 font-mono">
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
                        className="text-[11px] font-bold uppercase tracking-wider text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 flex items-center gap-1.5 transition-colors"
                      >
                        <LinkIcon size={13} />
                        {showUrlInput ? t('hideUrlInput') : t('pasteUrlDirectly')}
                      </button>

                      {showUrlInput && (
                        <input
                          type="text"
                          value={coverImage}
                          onChange={(e) => setCoverImage(e.target.value)}
                          className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-800 px-3.5 py-2 text-xs rounded-none focus:outline-none focus:border-red-600 dark:focus:border-red-500 transition-colors text-neutral-900 dark:text-white font-mono"
                          placeholder="https://image-link.com/cover.jpg"
                        />
                      )}
                    </div>
                  </div>

                  {/* Right Column: Information Fields */}
                  <div className="flex-1 w-full space-y-8">
                    {/* Title */}
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-[0.2em] opacity-40 mb-2">
                        {t('title')} *
                      </label>
                      <input
                        required
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full bg-transparent border-b border-neutral-300 dark:border-neutral-700 pb-2 text-2xl sm:text-4xl md:text-5xl font-light focus:outline-none focus:border-red-600 dark:focus:border-red-500 transition-colors placeholder-neutral-400 dark:placeholder-neutral-500 rounded-none text-red-600 dark:text-red-500 tracking-tighter"
                        placeholder="..."
                      />
                    </div>

                    {/* Authors */}
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-[0.2em] opacity-40 mb-2">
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
                        <label className="block text-[10px] font-mono uppercase tracking-[0.2em] opacity-40 mb-2">
                          {t('volumes')} *
                        </label>
                        <input
                          required
                          type="text"
                          inputMode="numeric"
                          value={volumes}
                          onChange={(e) => setVolumes(e.target.value.replace(/\D/g, ''))}
                          className="w-full bg-transparent border-b border-neutral-300 dark:border-neutral-700 pb-2 text-2xl font-light focus:outline-none focus:border-red-600 dark:focus:border-red-500 transition-colors rounded-none tabular-nums text-neutral-900 dark:text-white"
                          placeholder="22"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-[10px] font-mono uppercase tracking-[0.2em] opacity-40">
                            {t('readingYear')} *
                          </label>
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={() => setReadingYear(new Date().getFullYear().toString())}
                            className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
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
                            className="w-full bg-transparent border-b border-neutral-300 dark:border-neutral-700 pb-2 pr-14 text-2xl font-light focus:outline-none focus:border-red-600 dark:focus:border-red-500 transition-colors rounded-none tabular-nums text-neutral-900 dark:text-white placeholder-neutral-400 dark:placeholder-neutral-500"
                            placeholder={new Date().getFullYear().toString()}
                          />
                          <div className="absolute right-0 bottom-2.5 flex items-center gap-1 text-neutral-400">
                            <button
                              type="button"
                              tabIndex={-1}
                              onClick={() => {
                                const current = parseInt(readingYear, 10) || new Date().getFullYear();
                                setReadingYear(Math.max(1900, current - 1).toString());
                              }}
                              className="w-6 h-6 flex items-center justify-center hover:text-neutral-900 dark:hover:text-white border border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 text-xs font-mono transition-colors"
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
                              className="w-6 h-6 flex items-center justify-center hover:text-neutral-900 dark:hover:text-white border border-neutral-300 dark:border-neutral-700 hover:border-neutral-400 text-xs font-mono transition-colors"
                              title={t('nextYear')}
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <div className="min-h-[18px] mt-1 text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                          {readingYear.length === 4 ? (
                            <span className="text-emerald-600 dark:text-emerald-400">
                              ✓ {readingYear}
                            </span>
                          ) : (
                            <span>{t('yearFormatPrompt')}</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono uppercase tracking-[0.2em] opacity-40 mb-2">
                          {t('score')} (0-10)
                        </label>
                        <select
                          value={score}
                          onChange={(e) => setScore(parseInt(e.target.value, 10))}
                          className="w-full bg-transparent border-b border-neutral-300 dark:border-neutral-700 pb-2 text-2xl font-light focus:outline-none focus:border-red-600 dark:focus:border-red-500 transition-colors rounded-none appearance-none cursor-pointer text-neutral-900 dark:text-white"
                        >
                          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                            <option key={n} value={n} className="bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white text-base">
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
                        <label className="block text-[10px] font-mono uppercase tracking-[0.2em] opacity-40 mb-2">
                          {t('demography')} *
                        </label>
                        <select
                          required
                          value={demography}
                          onChange={(e) => setDemography(e.target.value)}
                          className="w-full bg-transparent border-b border-neutral-300 dark:border-neutral-700 pb-2 text-2xl font-light focus:outline-none focus:border-red-600 dark:focus:border-red-500 transition-colors rounded-none appearance-none cursor-pointer text-neutral-900 dark:text-white"
                        >
                          {['Seinen', 'Shonen', 'Shojo', 'Josei', 'Kodomo'].map((d) => (
                            <option key={d} value={d} className="bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white text-base">
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono uppercase tracking-[0.2em] opacity-40 mb-2">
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
                      <label className="block text-[10px] font-mono uppercase tracking-[0.2em] opacity-40 mb-2">
                        {t('curatorNotes')}
                      </label>
                      <textarea
                        rows={4}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full bg-white dark:bg-neutral-950 border border-neutral-300 dark:border-neutral-800 p-4 rounded-none text-sm font-sans text-neutral-900 dark:text-white focus:outline-none focus:border-red-600 dark:focus:border-red-500 transition-colors resize-none placeholder-neutral-400 dark:placeholder-neutral-500"
                        placeholder={t('notesPlaceholder')}
                      />
                    </div>
                  </div>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
