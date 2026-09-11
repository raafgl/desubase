const fs = require('fs');
let content = fs.readFileSync('src/components/Header.tsx', 'utf-8');

const regex = /<div className="pt-16 border-t border-neutral-300 dark:border-neutral-800">[\s\S]*?(?=<\/div>\s*<\/div>\s*<div className="w-full md:w-1\/3)/;

const newContent = `<div className="pt-16 border-t border-neutral-300 dark:border-neutral-800">
                   <div className="flex flex-col xl:flex-row gap-12 xl:gap-16 items-start">
                     
                     <div className="shrink-0">
                       <label className="text-xs uppercase tracking-[0.2em] opacity-50 block mb-6 md:mb-8 text-red-600 dark:text-red-500">{t('theme')}</label>
                       <button onClick={toggleTheme} className="hover:opacity-50 transition-opacity text-xl md:text-2xl font-light text-left flex items-center gap-4">
                         {isDark ? <Sun size={22} /> : <Moon size={22} />} {isDark ? t('light') : t('dark')}
                       </button>
                     </div>

                     <div className="flex-1 max-w-sm">
                       <label className="text-xs uppercase tracking-[0.2em] opacity-50 mb-6 md:mb-8 text-red-600 dark:text-red-500 flex items-center gap-2">
                         <Palette size={14} className="text-red-600 dark:text-red-500" />
                         {t('accentColor')}
                       </label>
                       <div className="p-4 rounded-2xl bg-neutral-200/50 dark:bg-neutral-900/50 border border-neutral-300 dark:border-neutral-800 space-y-4">
                         <div className="flex items-center gap-3">
                           <div className="relative w-10 h-10 rounded-xl overflow-hidden border border-neutral-300 dark:border-neutral-700 shrink-0 shadow-inner">
                             <input
                               type="color"
                               value={accentColor}
                               onChange={(e) => onAccentColorChange(e.target.value)}
                               className="absolute -inset-2 w-16 h-16 cursor-pointer opacity-0"
                             />
                             <div className="w-full h-full" style={{ backgroundColor: accentColor }} />
                           </div>
                           <div className="flex-1 relative">
                             <input
                               type="text"
                               value={hexInput}
                               onChange={(e) => handleHexChange(e.target.value)}
                               placeholder="#DC2626"
                               maxLength={7}
                               className="w-full bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded-xl px-3 py-2 text-xs font-mono font-bold focus:outline-none focus:border-red-500 uppercase"
                             />
                           </div>
                           <button
                             onClick={() => onAccentColorChange('#dc2626')}
                             className="p-2 text-xs font-mono opacity-60 hover:opacity-100 hover:text-red-500 transition-all border border-neutral-300 dark:border-neutral-700 rounded-xl"
                             title={t('cancel')}
                           >
                             <RotateCcw size={16} />
                           </button>
                         </div>
                         <div className="flex items-center gap-2 pt-1 overflow-x-auto pb-1" data-lenis-prevent>
                           <span className="text-[10px] font-mono opacity-50 uppercase mr-1 shrink-0">Presets:</span>
                           {[
                             { name: 'Red', hex: '#dc2626' },
                             { name: 'Crimson', hex: '#e11d48' },
                             { name: 'Orange', hex: '#f97316' },
                             { name: 'Amber', hex: '#d97706' },
                             { name: 'Emerald', hex: '#059669' },
                             { name: 'Cyan', hex: '#0891b2' },
                             { name: 'Blue', hex: '#2563eb' },
                             { name: 'Purple', hex: '#7c3aed' },
                             { name: 'Pink', hex: '#db2777' }
                           ].map((preset) => (
                             <button
                               key={preset.hex}
                               onClick={() => onAccentColorChange(preset.hex)}
                               className={\`w-6 h-6 rounded-full border transition-transform shrink-0 \${
                                 accentColor.toLowerCase() === preset.hex.toLowerCase()
                                   ? 'scale-125 border-neutral-900 dark:border-white ring-2 ring-red-500'
                                   : 'border-transparent hover:scale-110'
                               }\`}
                               style={{ backgroundColor: preset.hex }}
                               title={preset.name}
                             />
                           ))}
                         </div>
                       </div>
                     </div>

                     <div className="shrink-0">
                       <label className="text-xs uppercase tracking-[0.2em] opacity-50 block mb-6 md:mb-8 text-red-600 dark:text-red-500">{t('language')}</label>
                       <div className="flex gap-4 text-xl md:text-2xl font-light">
                         <button onClick={() => setLanguage('en')} className={\`hover:opacity-50 transition-opacity \${language === 'en' ? 'text-red-600 dark:text-red-500 font-medium' : 'opacity-40'}\`}>
                           EN
                         </button>
                         <span className="opacity-20">|</span>
                         <button onClick={() => setLanguage('es')} className={\`hover:opacity-50 transition-opacity \${language === 'es' ? 'text-red-600 dark:text-red-500 font-medium' : 'opacity-40'}\`}>
                           ES
                         </button>
                       </div>
                     </div>

                   </div>
                 </div>`;

content = content.replace(regex, newContent);

fs.writeFileSync('src/components/Header.tsx', content);
