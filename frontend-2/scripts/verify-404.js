async function test() {
  const [res404, resWwu, resTimeline] = await Promise.all([
    fetch('http://localhost:3001/404'),
    fetch('http://localhost:3001/work-with-us'),
    fetch('http://localhost:3001/timeline')
  ]);

  console.log('/404 status:', res404.status);
  console.log('/work-with-us status:', resWwu.status);
  console.log('/timeline status:', resTimeline.status);

  const text404 = await res404.text();
  console.log('/404 has 404 text:', text404.includes('404') && text404.includes('This page could not be found'));

  const timelineHtml = await resTimeline.text();
  console.log('timeline has Typeform link:', timelineHtml.includes('At5zBV5p'));
  console.log('timeline has /404 link:', timelineHtml.includes('href="/404"'));
}

test().catch(console.error);
