const fs = require('fs');
let content = fs.readFileSync('src/components/MangaList.tsx', 'utf-8');

content = content.replace(
  "manga.volumes === 1 ? 'VOL' : 'VOLS'",
  "manga.volumes === 1 ? t('vol') : t('vols')"
);

fs.writeFileSync('src/components/MangaList.tsx', content);
console.log('patched list vols');
