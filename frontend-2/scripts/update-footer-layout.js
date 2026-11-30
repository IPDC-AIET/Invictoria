const fs = require('fs');

const files = [
  'frontend-2/public/about-content.html',
  'frontend-2/public/bts-content.html',
  'frontend-2/public/homepage-content.html',
  'frontend-2/public/launches-content.html',
  'frontend-2/public/leaderboard-content.html',
  'frontend-2/public/social-content-content.html',
  'frontend-2/public/timeline-content.html'
];

const cssRule = '<style>.g_footer_aside { display: flex !important; flex-direction: column !important; width: 100% !important; gap: 2.5rem !important; } .footer_aside_row_top { display: flex !important; flex-direction: row !important; justify-content: flex-start !important; gap: 4rem !important; width: 100% !important; max-width: 600px !important; } .footer_aside_details.is-clock { width: 100% !important; max-width: 600px !important; margin-top: 1rem !important; }</style>';

for (const file of files) {
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes('class="g_footer_aside"')) {
    if (!html.includes('footer_aside_row_top')) {
      const asideStart = html.indexOf('<div class="g_footer_aside">');
      const clockStart = html.indexOf('<div class="footer_aside_details is-clock">', asideStart);
      
      if (asideStart !== -1 && clockStart !== -1) {
        const topContent = html.slice(asideStart + '<div class="g_footer_aside">'.length, clockStart);
        const clockContentAndRest = html.slice(clockStart);
        
        const newAside = '<div class="g_footer_aside">' + cssRule + '<div class="footer_aside_row_top">' + topContent + '</div>' + clockContentAndRest;
        html = html.slice(0, asideStart) + newAside;
        fs.writeFileSync(file, html, 'utf8');
        console.log('Updated footer layout in:', file);
      }
    }
  }
}
