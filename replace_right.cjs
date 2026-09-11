const fs = require('fs');
let code = fs.readFileSync('src/components/RightRailControls.tsx', 'utf-8');

const startIdx = code.indexOf('<motion.aside');
const endIdx = code.indexOf('</motion.aside>') + '</motion.aside>'.length;

const newAside = `<motion.aside
      initial={false}
      animate={{ width: isExpanded ? 320 : 72 }}
      transition={{ ease: "easeInOut", duration: 0.35 }}
      className={\`fixed top-0 right-0 h-screen z-50 border-l border-neutral-300 dark:border-neutral-800 bg-[#F5F5F3]/85 dark:bg-[#0C0C0C]/85 backdrop-blur-xl overflow-hidden flex flex-col\`}
    >
      <div className="w-[320px] h-full flex flex-row shrink-0 absolute right-0">

        {/* 248px Expanded Content Column (On the Left Side of Right Rail) */}
        <div className="w-[248px] h-full flex flex-col shrink-0 border-r border-neutral-300 dark:border-neutral-800">
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="w-full h-full flex flex-col"
              >
` + code.substring(code.indexOf('{/* Drawer Scrollable Content */}'), code.indexOf('{/* Drawer Footer */}')) + `
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        {/* 72px Persistent Anchor Column (On the Right Side) */}
        <div className="w-[72px] h-full flex flex-col items-center shrink-0">
          <div className="flex flex-col items-center w-full">
            {/* Menu Button FIRST */}
            <button
              type="button"
              onClick={onToggleExpand}
              className={\`relative w-full aspect-square flex items-center justify-center border-b border-neutral-300 dark:border-neutral-800 transition-colors duration-200 shadow-none group bg-transparent \${
                isExpanded 
                  ? 'bg-red-600 dark:bg-red-500 text-white hover:bg-red-700 dark:hover:bg-red-600'
                  : 'text-neutral-900 dark:text-white hover:bg-red-600 dark:hover:bg-red-500 hover:text-white'
              }\`}
              title={t('menu')}
            >
              <Menu size={20} strokeWidth={2} />
            </button>
            
            {/* Save Button SECOND */}
            <button
              type="button"
              onClick={onForceSave}
              className="w-full aspect-square flex items-center justify-center border-b border-neutral-300 dark:border-neutral-800 bg-transparent text-neutral-900 dark:text-white hover:text-white hover:bg-red-600 dark:hover:bg-red-500 transition-colors duration-200 shadow-none"
              title={t('save')}
            >
              <Save size={20} strokeWidth={2} />
            </button>
          </div>

          {/* PAGES with Navigation */}
          {totalPages > 0 && (
            <div className="hidden lg:flex flex-col w-full py-4 border-b border-neutral-300 dark:border-neutral-800 text-center">
              <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 dark:text-neutral-400 mb-2 truncate px-2">
                PAGES
              </div>
              
              <div className="flex flex-col space-y-0.5 max-h-[50vh] overflow-y-auto no-scrollbar px-1" data-lenis-prevent>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                  const isCurrent = currentPage === pageNum;
                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => onPageChange && onPageChange(pageNum)}
                      className={\`group flex items-center justify-center py-1.5 px-1 rounded-none text-xs font-semibold tracking-tight transition-all text-center w-full \${
                        isCurrent
                          ? 'bg-red-600 dark:bg-red-500 text-white'
                          : 'text-neutral-600 dark:text-neutral-400 hover:bg-red-600 dark:hover:bg-red-500 hover:text-white bg-transparent'
                      }\`}
                    >
                      <span className="tabular-nums font-mono text-[11px] text-center w-full">
                        {pageNum}
                      </span>
                    </button>
                  );
                })}
              </div>

              {totalPages > 1 && (
                <div className="flex flex-col items-center w-full border-t border-neutral-300 dark:border-neutral-800 mt-3">
                  <button
                    type="button"
                    onClick={() => onPageChange && onPageChange(Math.max(currentPage - 1, 1))}
                    disabled={currentPage === 1}
                    className="w-full flex justify-center p-3 rounded-none bg-transparent hover:bg-red-600 dark:hover:bg-red-500 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors text-neutral-900 dark:text-white border-b border-neutral-300 dark:border-neutral-800"
                    title={t('previous')}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-[9px] uppercase font-bold tracking-wider opacity-60 py-2">
                    NAV
                  </span>
                  <button
                    type="button"
                    onClick={() => onPageChange && onPageChange(Math.min(currentPage + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="w-full flex justify-center p-3 rounded-none bg-transparent hover:bg-red-600 dark:hover:bg-red-500 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors text-neutral-900 dark:text-white border-t border-neutral-300 dark:border-neutral-800"
                    title={t('next')}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.aside>`;

code = code.substring(0, startIdx) + newAside + code.substring(endIdx);

// replace drawer content margin classes (padding adjustment for minimal look)
code = code.replace(/<div className="flex-1 overflow-y-auto p-6 space-y-8"/g, '<div className="flex-1 overflow-y-auto p-5 space-y-6"');
fs.writeFileSync('src/components/RightRailControls.tsx', code);

