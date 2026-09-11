const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach((file) => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
      results.push(file);
    }
  });
  return results;
}

const files = walk('./src/components');
files.push('./src/App.tsx');

let issues = [];

files.forEach(file => {
  const content = fs.readFileSync(file, 'utf-8');
  const buttonRegex = /<button[^>]*>([\s\S]*?)<\/button>/g;
  let match;
  while ((match = buttonRegex.exec(content)) !== null) {
    const openingTag = match[0].substring(0, match[0].indexOf('>'));
    const innerContent = match[1];
    
    // Check if it has an aria-label or title
    const hasAria = /aria-label=/.test(openingTag);
    const hasTitle = /title=/.test(openingTag);
    
    if (!hasAria && !hasTitle) {
      issues.push({
        file,
        tag: match[0].substring(0, 100).replace(/\n/g, ' ') + '...'
      });
    }
  }
});

console.log(JSON.stringify(issues, null, 2));
