const fs = require('fs');
let content = fs.readFileSync('src/i18n.ts', 'utf-8');

content = content.replace(
  "close: 'Close',",
  "close: 'Close',\n    filter: 'Filter',"
);
content = content.replace(
  "close: 'Cerrar',",
  "close: 'Cerrar',\n    filter: 'Filtro',"
);

fs.writeFileSync('src/i18n.ts', content);
