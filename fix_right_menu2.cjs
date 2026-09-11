const fs = require('fs');
let code = fs.readFileSync('src/components/RightRailControls.tsx', 'utf-8');

const targetStr = `              <motion.div
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="w-full h-full flex flex-col"
              >
              </motion.div>`;

const replacementStr = `              <motion.div
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="w-full h-full flex flex-col"
              >
                <div className="flex-1 overflow-y-auto py-2" data-lenis-prevent>
                  <div className="flex flex-col">
                    <div className="px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-neutral-500 dark:text-neutral-400">
                      {t('systemAndPreferences')}
                    </div>
                    
                    <button onClick={() => handleAction(onOpenExport)} className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 transition-colors text-left group border-none outline-none">
                      <div className="text-neutral-500 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors"><Download size={18} strokeWidth={1.5} /></div>
                      <div>
                        <div className="text-sm font-medium text-neutral-900 dark:text-white">{t('exportData')}</div>
                        <div className="text-[11px] text-neutral-500">{t('downloadJson')}</div>
                      </div>
                    </button>
                    
                    <button onClick={() => handleAction(onOpenImport)} className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 transition-colors text-left group border-none outline-none">
                      <div className="text-neutral-500 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors"><Upload size={18} strokeWidth={1.5} /></div>
                      <div>
                        <div className="text-sm font-medium text-neutral-900 dark:text-white">{t('importData')}</div>
                        <div className="text-[11px] text-neutral-500">{t('uploadJson')}</div>
                      </div>
                    </button>
                    
                    <button onClick={() => handleAction(onOpenBackup)} className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 transition-colors text-left group border-none outline-none">
                      <div className="text-neutral-500 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors"><Database size={18} strokeWidth={1.5} /></div>
                      <div>
                        <div className="text-sm font-medium text-neutral-900 dark:text-white">{t('manageBackups')}</div>
                        <div className="text-[11px] text-neutral-500">{t('createRestoreBackups')}</div>
                      </div>
                    </button>

                    <div className="my-2 border-t border-neutral-300 dark:border-neutral-800" />
                    
                    <button onClick={() => handleAction(onOpenStats)} className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 transition-colors text-left group border-none outline-none">
                      <div className="text-neutral-500 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors"><BarChart3 size={18} strokeWidth={1.5} /></div>
                      <div>
                        <div className="text-sm font-medium text-neutral-900 dark:text-white">{t('collectionStats')}</div>
                        <div className="text-[11px] text-neutral-500">{t('viewAnalytics')}</div>
                      </div>
                    </button>
                    
                    <button onClick={() => handleAction(onOpenStyle)} className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-neutral-200/50 dark:hover:bg-neutral-800/50 transition-colors text-left group border-none outline-none">
                      <div className="text-neutral-500 group-hover:text-red-600 dark:group-hover:text-red-500 transition-colors"><Palette size={18} strokeWidth={1.5} /></div>
                      <div>
                        <div className="text-sm font-medium text-neutral-900 dark:text-white">{t('styleAndTheme')}</div>
                        <div className="text-[11px] text-neutral-500">{t('customizeAppearance')}</div>
                      </div>
                    </button>
                    
                    <div className="my-2 border-t border-neutral-300 dark:border-neutral-800" />
                    
                    <button onClick={() => handleAction(onOpenDeleteAll)} className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors text-left group border-none outline-none">
                      <div className="text-red-500 group-hover:text-red-600 transition-colors"><Trash2 size={18} strokeWidth={1.5} /></div>
                      <div>
                        <div className="text-sm font-medium text-red-600 dark:text-red-500">{t('deleteAll')}</div>
                        <div className="text-[11px] text-red-500/70">{t('dangerZone')}</div>
                      </div>
                    </button>
                  </div>
                </div>
              </motion.div>`;

code = code.replace(targetStr, replacementStr);
fs.writeFileSync('src/components/RightRailControls.tsx', code);
