const fs = require('fs');

const files = [
  'src/components/BackupModal.tsx',
  'src/components/ConfirmModal.tsx',
  'src/components/ExportModal.tsx',
  'src/components/ImportModal.tsx',
  'src/components/MetadataImporter.tsx',
  'src/components/StatsModal.tsx',
  'src/components/Toast.tsx'
];

for (const file of files) {
  let content = fs.readFileSync(file, 'utf-8');
  content = content.replace(
    "import React from 'react';\nimport { useTranslation } from '../context/LanguageContext';, {",
    "import React, {"
  );
  content = content.replace(
    "import React from 'react';\nimport { useTranslation } from '../context/LanguageContext'; from 'react';",
    "import React from 'react';"
  );
  
  // Now safely prepend the import at the top
  content = "import { useTranslation } from '../context/LanguageContext';\n" + content;
  
  fs.writeFileSync(file, content);
}
console.log('Fixed imports');
