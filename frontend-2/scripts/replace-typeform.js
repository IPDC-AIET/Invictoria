const fs = require('fs');
const path = require('path');

function replaceInDir(dir) {
  let count = 0;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    if (file === 'node_modules' || file === '.git' || file === '.next') continue;
    const full = path.join(dir, file);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      count += replaceInDir(full);
    } else if (file.endsWith('.html') || file.endsWith('.ts') || file.endsWith('.tsx') || file.endsWith('.js')) {
      let content = fs.readFileSync(full, 'utf8');
      if (content.includes("/404") || content.includes('form.typeform.com/to/At5zBV5p')) {
        // Replace target="_blank" href="/404" data-barba-prevent="self"content = content.replace(/href=["']https:\/\/form\.typeform\.com\/to\/At5zBV5p(?:\?[^"']*)?["']\s*(target=["']_blank["'])?/g, 'href="/404" data-barba-prevent="self"');
        content = content.replace(/href=["']https:\/\/form\.typeform\.com\/to\/At5zBV5p["']/g, 'href="/404" data-barba-prevent="self"');
        content = content.replace(/"https:\/\/form\.typeform\.com\/to\/At5zBV5p"/g, '"/404"');
        content = content.replace(/'https:\/\/form\.typeform\.com\/to\/At5zBV5p'/g, '"/404"');
        
        fs.writeFileSync(full, content, 'utf8');
        console.log('Updated:', full);
        count++;
      }
    }
  }
  return count;
}

const updatedCount = replaceInDir('.');
console.log('Total files updated:', updatedCount);
