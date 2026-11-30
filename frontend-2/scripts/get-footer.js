const fs = require('fs');
const html = fs.readFileSync('frontend-2/public/homepage-content.html', 'utf8');
const idx = html.indexOf('Headquarters');
const s = html.lastIndexOf('<footer', idx);
const e = html.indexOf('</footer', idx) + 9;
fs.writeFileSync('footer-snippet.html', html.slice(s, e));
console.log('Done');
