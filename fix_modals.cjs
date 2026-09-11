const fs = require('fs');

const modals = [
  'src/components/StyleModal.tsx',
  'src/components/StatsModal.tsx',
  'src/components/AddEditModal.tsx',
  'src/components/ImportModal.tsx',
  'src/components/DeleteAllModal.tsx',
  'src/components/ExportModal.tsx',
  'src/components/BackupModal.tsx',
  'src/components/ConfirmModal.tsx',
  'src/components/MangaDetailModal.tsx'
];

for (const modal of modals) {
  let content = fs.readFileSync(modal, 'utf-8');
  
  if (content.includes('useFocusTrap')) continue;

  // Insert import after the last import
  const importMatch = content.lastIndexOf('import ');
  const endOfImport = content.indexOf('\n', importMatch);
  
  content = content.slice(0, endOfImport + 1) + 
            "import { useFocusTrap } from '../hooks/useFocusTrap';\n" + 
            content.slice(endOfImport + 1);
            
  // Find the component definition
  const componentMatch = content.match(/export const [A-Za-z]+Modal(?:[^=]+)=\s*\([^)]*\)\s*=>\s*\{/);
  if (componentMatch) {
    const insertPos = componentMatch.index + componentMatch[0].length;
    content = content.slice(0, insertPos) +
              "\n  const modalRef = useFocusTrap(isOpen);" +
              content.slice(insertPos);
  }
  
  // Find motion.div or div that is the modal container (after onClick={onClose} or similar overlay)
  // We can look for `<motion.div` and add `ref={modalRef}`
  // We need to find the FIRST motion.div that represents the modal content. Usually inside the overlay.
  const motionDivMatch = content.indexOf('<motion.div');
  if (motionDivMatch !== -1) {
    content = content.replace('<motion.div', '<motion.div\n            ref={modalRef}');
  }
  
  fs.writeFileSync(modal, content, 'utf-8');
}
