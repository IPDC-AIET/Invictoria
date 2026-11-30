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

const desktopSnippet = '<li class="navbar_links_li"><a class="button-032 w-inline-block" data-button-032="" data-wf--global-link-text--variant="base" href="/signin"><span class="button-032__bg"></span><span class="button-032__inner"><div class="button-032__visuals"><img alt="" class="button-032__image" loading="lazy" src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6a95001de755613abc128942_image%2080.avif"/><img alt="" class="button-032__image" loading="lazy" src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5b5798227f8929aa8_image%2079.avif"/><img alt="" class="button-032__image" loading="lazy" src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6a95001dbe1c96a5dd04f96a_image%2078.avif"/><img alt="" class="button-032__image" loading="lazy" src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6a95001dfae9ae9cf7ba8e8a_image%2067.avif"/><img alt="" class="button-032__image" loading="lazy" src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5aaac254951507f82_image%2081.avif"/></div><span class="button-032__text" data-button-032-text="">Sign In</span></span></a></li>';

const menuSnippet = '<div class="menu_links_li"><a class="button-032 w-inline-block" data-button-032="" data-wf--global-link-text--variant="menu" href="/signin"><span class="button-032__bg"></span><span class="button-032__inner"><div class="button-032__visuals"><img alt="" class="button-032__image" loading="lazy" src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6a95001de755613abc128942_image%2080.avif"/><img alt="" class="button-032__image" loading="lazy" src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5b5798227f8929aa8_image%2079.avif"/><img alt="" class="button-032__image" loading="lazy" src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6a95001dbe1c96a5dd04f96a_image%2078.avif"/><img alt="" class="button-032__image" loading="lazy" src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6a95001dfae9ae9cf7ba8e8a_image%2067.avif"/><img alt="" class="button-032__image" loading="lazy" src="https://cdn.prod.website-files.com/6a4dd6efc88389b48f5bdd17/6aa111e5aaac254951507f82_image%2081.avif"/></div><span class="button-032__text w-variant-2dbd9098-acde-8433-540d-6e6c364e6b1b" data-button-032-text="">Sign In</span></span></a></div>';

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let modified = false;

  // Insert desktop link after Leaderboard in navbar_links_ul
  const targetDesktop = 'data-button-032-text="">Leaderboard</span></span></a></li>';
  if (content.includes(targetDesktop) && !content.includes('href="/signin"')) {
    content = content.replace(targetDesktop, targetDesktop + desktopSnippet);
    modified = true;
  }

  // Insert mobile menu link if menu_links_ul exists
  const targetMenu = 'data-button-032-text="">Leaderboard</span></span></a></div>';
  if (content.includes(targetMenu) && !content.includes('data-wf--global-link-text--variant="menu" href="/signin"')) {
    content = content.replace(targetMenu, targetMenu + menuSnippet);
    modified = true;
  }

  if (modified) {
    fs.writeFileSync(file, content, 'utf8');
    console.log('Updated:', file);
  } else {
    console.log('Skipped or already present:', file);
  }
}
