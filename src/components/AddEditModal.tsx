import { useTranslation } from "../context/LanguageContext";
import { compressImage } from '../utils/imageUtils';
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Manga, MainView } from '../types';
import { X, Save, Upload, Image as ImageIcon, Link as LinkIcon, Trash2, AlertCircle } from 'lucide-react';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { PublisherCombobox } from './PublisherCombobox';
import { AuthorsInput } from './AuthorsInput';
import { ModalMeshBackground } from './ModalMeshBackground';

interface AddEditModalProps {
  manga?: Manga | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (manga: Partial<Manga>) => Promise<void>;
  existingPublishers?: string[];
  existingAuthors?: string[];
  mainView?: MainView;
}

export const AddEditModal: React.FC<AddEditModalProps> = ({
  manga,
  isOpen,
  onClose,
  onSave,
  existingPublishers = [],
  existingAuthors = [],
  mainView = 'database'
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

  const sectionActiveTextColor =
    mainView === 'database'
      ? 'text-[#7b75b4]'
      : mainView === 'search'
      ? 'text-[#207686]'
      : 'text-[#f0867b]';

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
            className="w-full max-w-5xl bg-transparent shadow-2xl border border-[#fffcef] rounded-none flex flex-col my-auto relative overflow-hidden max-h-[92vh] text-[#fffcef]"
            onClick={(e) => e.stopPropagation()}
          >
            <ModalMeshBackground view={mainView} />

            {/* Modal Top Bar */}
            <div className="h-12 border-b border-[#fffcef] px-6 sm:px-8 flex items-center justify-between bg-[#fffcef]/10 backdrop-blur shrink-0 relative z-10">
              <span className="text-xs font-bold uppercase tracking-[0.15em] text-[#fffcef]">
                {manga ? t('editEntry') : t('addNewManga')}
              </span>

              <button
                type="button"
                onClick={onClose}
                className={`w-7 h-7 flex items-center justify-center border border-[#fffcef] bg-transparent text-[#fffcef] hover:bg-[#fffcef] hover:${sectionActiveTextColor} transition-colors active:scale-95`}
                aria-label={t('close')}
              >
                <X size={14} />
              </button>
            </div>

            {/* Scrollable Modal Body */}
            <div 
              data-lenis-prevent 
              className="flex-1 overflow-y-auto overscroll-contain min-h-0 p-6 sm:p-10 space-y-8 relative z-10"
            >
              {/* Database-Consistent Section Header */}
              <div className="relative pb-6 border-b border-[#fffcef]">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="flex items-center sm:items-baseline gap-4">
                    <h2 className="text-3xl sm:text-5xl md:text-6xl font-bold tracking-tight text-[#fffcef]">
                      {manga ? t('editEntry') : t('addNewManga')}
                    </h2>
                    <span className="h-7 inline-flex items-center text-xs uppercase font-semibold tracking-wider text-[#fffcef] bg-[#fffcef]/15 px-2.5 rounded-none border border-[#fffcef]">
                      {t('entrySingle')}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto shrink-0">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-5 py-1.5 rounded-none border border-[#fffcef] bg-transparent text-[#fffcef] text-xs font-semibold uppercase tracking-[0.15em] hover:bg-[#fffcef]/20 transition-colors active:scale-95"
                    >
                      {t('cancel')}
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSaving}
                      className={`flex items-center gap-2 px-6 py-1.5 rounded-none bg-[#fffcef] ${sectionActiveTextColor} text-xs font-semibold uppercase tracking-[0.15em] hover:bg-[#fffcef]/90 transition-opacity disabled:opacity-40 active:scale-95 border border-[#fffcef] shadow-sm`}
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

              {/* Form Content - directly positioned on modal canvas without container box or bottom buttons */}
              <form onSubmit={handleSubmit} className="w-full">
                <div className="flex flex-col lg:flex-row gap-8 lg:gap-12 items-start">
                  
                  {/* Left Column: Cover Image Frame */}
                  <div className="w-full lg:w-72 shrink-0 flex flex-col gap-4">
                    <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 font-bold">
                      {t('coverImage')}
                    </label>

                    <div className="relative aspect-[2/3] w-full bg-black/20 border border-[#fffcef]/40 rounded-none flex flex-col items-center justify-center overflow-hidden group">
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
                              className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] bg-[#fffcef] text-neutral-900 px-4 py-2 rounded-none font-bold hover:bg-[#fffcef]/90 transition-colors"
                            >
                              <Upload size={14} /> {t('changeImage')}
                            </button>
                            <button
                              type="button"
                              onClick={() => setCoverImage('')}
                              className="flex items-center gap-2 text-xs uppercase tracking-[0.15em] bg-black/50 text-[#fffcef] border border-[#fffcef]/60 px-4 py-2 rounded-none font-bold hover:bg-black/70 transition-colors"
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
                          <div className="p-4 rounded-none bg-[#fffcef]/15 text-[#fffcef] mb-3 border border-[#fffcef]/40">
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
                        className="text-[11px] font-bold uppercase tracking-wider text-[#fffcef]/80 hover:text-[#fffcef] flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <LinkIcon size={13} />
                        {showUrlInput ? t('hideUrlInput') : t('pasteUrlDirectly')}
                      </button>

                      {showUrlInput && (
                        <input
                          type="text"
                          value={coverImage}
                          onChange={(e) => setCoverImage(e.target.value)}
                          className="w-full bg-black/20 border border-[#fffcef]/40 px-3.5 py-2 text-xs rounded-none focus:outline-none focus:border-[#fffcef] transition-colors text-[#fffcef] placeholder-[#fffcef]/40 font-mono"
                          placeholder="https://image-link.com/cover.jpg"
                        />
                      )}
                    </div>
                  </div>

                  {/* Right Column: Information Fields */}
                  <div className="flex-1 w-full space-y-8">
                    {/* Title */}
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-2 font-bold">
                        {t('title')} *
                      </label>
                      <input
                        required
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full bg-transparent border-b border-[#fffcef]/50 pb-2 text-2xl sm:text-4xl md:text-5xl font-light focus:outline-none focus:border-[#fffcef] transition-colors placeholder-[#fffcef]/40 rounded-none text-[#fffcef] tracking-tighter"
                        placeholder="..."
                      />
                    </div>

                    {/* Authors */}
                    <div>
                      <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-2 font-bold">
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
                        <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-2 font-bold">
                          {t('volumes')} *
                        </label>
                        <input
                          required
                          type="text"
                          inputMode="numeric"
                          value={volumes}
                          onChange={(e) => setVolumes(e.target.value.replace(/\D/g, ''))}
                          className="w-full bg-transparent border-b border-[#fffcef]/50 pb-2 text-2xl font-light focus:outline-none focus:border-[#fffcef] transition-colors rounded-none tabular-nums text-[#fffcef] placeholder-[#fffcef]/40"
                          placeholder="22"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 font-bold">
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
                            className="w-full bg-transparent border-b border-[#fffcef]/50 pb-2 pr-14 text-2xl font-light focus:outline-none focus:border-[#fffcef] transition-colors rounded-none tabular-nums text-[#fffcef] placeholder-[#fffcef]/40"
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
                              className="w-6 h-6 flex items-center justify-center hover:bg-[#fffcef]/20 border border-[#fffcef]/40 text-xs font-mono transition-colors"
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
                              className="w-6 h-6 flex items-center justify-center hover:bg-[#fffcef]/20 border border-[#fffcef]/40 text-xs font-mono transition-colors"
                              title={t('nextYear')}
                            >
                              +
                            </button>
                          </div>
                        </div>
                        <div className="min-h-[18px] mt-1 text-[10px] font-mono text-[#fffcef]/80">
                          {readingYear.length === 4 ? (
                            <span className="text-[#fffcef] font-bold">
                              ✓ {readingYear}
                            </span>
                          ) : (
                            <span>{t('yearFormatPrompt')}</span>
                          )}
                        </div>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-2 font-bold">
                          {t('score')} (0-10)
                        </label>
                        <select
                          value={score}
                          onChange={(e) => setScore(parseInt(e.target.value, 10))}
                          className="w-full bg-transparent border-b border-[#fffcef]/50 pb-2 text-2xl font-light focus:outline-none focus:border-[#fffcef] transition-colors rounded-none appearance-none cursor-pointer text-[#fffcef]"
                        >
                          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                            <option key={n} value={n} className="bg-neutral-900 text-white text-base">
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
                        <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-2 font-bold">
                          {t('demography')} *
                        </label>
                        <select
                          required
                          value={demography}
                          onChange={(e) => setDemography(e.target.value)}
                          className="w-full bg-transparent border-b border-[#fffcef]/50 pb-2 text-2xl font-light focus:outline-none focus:border-[#fffcef] transition-colors rounded-none appearance-none cursor-pointer text-[#fffcef]"
                        >
                          {['Seinen', 'Shonen', 'Shojo', 'Josei', 'Kodomo'].map((d) => (
                            <option key={d} value={d} className="bg-neutral-900 text-white text-base">
                              {d}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-2 font-bold">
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
                      <label className="block text-[10px] font-mono uppercase tracking-[0.2em] text-[#fffcef]/80 mb-2 font-bold">
                        {t('curatorNotes')}
                      </label>
                      <textarea
                        rows={4}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        className="w-full bg-black/25 border border-[#fffcef]/40 p-4 rounded-none text-sm font-sans text-[#fffcef] focus:outline-none focus:border-[#fffcef] transition-colors resize-none placeholder-[#fffcef]/40"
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
