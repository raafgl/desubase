const fs = require('fs');
const glob = require('glob');
const path = require('path');

const files = fs.readdirSync('src/components').map(f => path.join('src/components', f)).filter(f => f.endsWith('.tsx'));

for (const file of files) {
  let content = fs.readFileSync(file, 'utf-8');
  if (content.includes('t(') && !content.includes('useTranslation')) {
    // Add import
    content = content.replace(
      "import React",
      "import React from 'react';\nimport { useTranslation } from '../context/LanguageContext';"
    );
    // Add to component body if missing
    if (!content.includes('const { t } = useTranslation();')) {
      // Find the first { after the component declaration
      // A bit tricky, let's just use regex for typical declarations
      content = content.replace(
        /(const \w+.*?=.*?\(\{.*?\}\).*?=>\s*\{|export const \w+.*?=.*?\(\{.*?\}\).*?=>\s*\{|export function \w+.*?\(\{.*?\}\).*?\{)/s,
        match => `${match}\n  const { t } = useTranslation();\n`
      );
    }
    fs.writeFileSync(file, content);
    console.log(`Patched ${file}`);
  }
}
