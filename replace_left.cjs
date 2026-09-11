const fs = require('fs');
let code = fs.readFileSync('src/components/LeftRailControls.tsx', 'utf-8');

const startIdx = code.indexOf('<motion.aside');
const endIdx = code.indexOf('</motion.aside>') + '</motion.aside>'.length;

const newAside = `<motion.aside
      initial={false}
      animate={{ width: isExpanded ? 320 : 72 }}
      transition={{ ease: "easeInOut", duration: 0.35 }}
      className={\`fixed top-0 left-0 h-screen z-50 border-r border-neutral-300 dark:border-neutral-800 bg-[#F5F5F3]/85 dark:bg-[#0C0C0C]/85 backdrop-blur-xl overflow-hidden flex flex-col\`}
    >
      <div className="w-[320px] h-full flex flex-row shrink-0 relative">
        {/* 72px Persistent Anchor Column */}
        <div className="w-[72px] h-full flex flex-col items-center shrink-0 border-r border-neutral-300 dark:border-neutral-800">
          <div className="flex flex-col items-center w-full">
            <button
              type="button"
              onClick={onToggleExpand}
              className={\`relative w-full aspect-square flex items-center justify-center border-b border-neutral-300 dark:border-neutral-800 transition-colors duration-200 shadow-none group bg-transparent \${
                isExpanded 
                  ? 'bg-red-600 dark:bg-red-500 text-white hover:bg-red-700 dark:hover:bg-red-600'
                  : 'text-neutral-900 dark:text-white hover:bg-red-600 dark:hover:bg-red-500 hover:text-white'
              }\`}
              title={\`\${t('filter')} \${isFiltered ? '(Active)' : ''}\`}
            >
              <SlidersHorizontal size={20} strokeWidth={2} />
              {isFiltered && !isExpanded && (
                <span className="absolute top-4 right-4 w-1.5 h-1.5 rounded-none bg-red-600 dark:bg-red-500" />
              )}
              {isFiltered && isExpanded && (
                <span className="absolute top-4 right-4 w-1.5 h-1.5 rounded-none bg-white" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onViewModeChange(viewMode === 'grid' ? 'list' : 'grid')}
              className="w-full aspect-square flex items-center justify-center border-b border-neutral-300 dark:border-neutral-800 bg-transparent text-neutral-900 dark:text-white hover:text-white hover:bg-red-600 dark:hover:bg-red-500 transition-colors duration-200 shadow-none"
              title={\`\${t('databaseView')} (\${viewMode === 'grid' ? t('grid') : t('list')})\`}
            >
              {viewMode === 'grid' ? (
                <LayoutGrid size={20} strokeWidth={2} />
              ) : (
                <LayoutList size={20} strokeWidth={2} />
              )}
            </button>
          </div>

          {/* Currently Applied Filter Information */}
          {isFiltered && (
            <div className="hidden lg:flex flex-col w-full py-4 border-b border-neutral-300 dark:border-neutral-800 bg-transparent text-xs items-center">
              <div className="flex flex-col items-center text-[10px] font-bold uppercase tracking-wider text-red-600 dark:text-red-500 w-full overflow-hidden">
                <span className="truncate w-full text-center">FLTR</span>
                {onResetFilter && (
                  <button
                    type="button"
                    onClick={onResetFilter}
                    className="hover:bg-red-600 dark:hover:bg-red-500 hover:text-white p-1.5 mt-1 border border-red-600/30 dark:border-red-500/30 rounded-none transition-colors"
                    title={t('reset')}
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Section Segments Index List */}
          {segments && segments.length > 0 && (
            <div className="hidden lg:flex flex-col w-full py-4 border-b border-neutral-300 dark:border-neutral-800">
              <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 dark:text-neutral-400 mb-2 text-center w-full truncate px-2">
                {sortField === 'score' ? 'SCR' : sortField === 'readingYear' ? 'YR' : 'IDX'}
              </div>
              <div className="flex flex-col space-y-0.5 max-h-[55vh] overflow-y-auto no-scrollbar px-1" data-lenis-prevent>
                {segments.map((seg) => {
                  const isActive = activeSegmentKey === seg.key;
                  return (
                    <button
                      key={seg.key}
                      type="button"
                      onClick={() => onSegmentClick && onSegmentClick(seg)}
                      className={\`group flex flex-col items-center py-1.5 px-1 rounded-none text-xs font-semibold tracking-tight transition-all text-center w-full \${
                        isActive
                          ? 'bg-red-600 dark:bg-red-500 text-white'
                          : 'text-neutral-600 dark:text-neutral-400 hover:bg-red-600 dark:hover:bg-red-500 hover:text-white bg-transparent'
                      }\`}
                      title={\`\${seg.label} (\${seg.count})\`}
                    >
                      <span className="truncate w-full">{seg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* 248px Expanded Content Column */}
        <div className="w-[248px] h-full flex flex-col shrink-0">
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="w-full h-full flex flex-col"
              >
` + code.substring(code.indexOf('{/* Drawer Scrollable Content */}'), code.indexOf('{/* Drawer Footer */}')) + `
                <div className="p-5 border-t border-neutral-300 dark:border-neutral-800 bg-transparent flex items-center justify-between shrink-0">
                  <span className="text-xs font-mono text-neutral-900 dark:text-white">
                    {filteredCount} {t('entriesCount')}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.aside>`;

code = code.substring(0, startIdx) + newAside + code.substring(endIdx);

// replace drawer content margin classes (padding adjustment for minimal look)
code = code.replace(/<div className="flex-1 overflow-y-auto p-6 space-y-7"/g, '<div className="flex-1 overflow-y-auto p-5 space-y-6"');
fs.writeFileSync('src/components/LeftRailControls.tsx', code);

