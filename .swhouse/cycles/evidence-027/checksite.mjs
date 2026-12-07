import { firefox } from 'playwright';

const url = process.argv[2] || 'https://astropeg.page.gd/';
const browser = await firefox.launch({ headless: true });
const page = await browser.newPage();

let resp = null;
try { resp = await page.goto(url, { waitUntil: 'commit', timeout: 60000 }); } catch (e) { console.log('goto:', e.message); }

// The free host may show a JavaScript anti-bot challenge that redirects (?i=1) after setting a cookie.
// A real browser engine passes it; give the navigation time to settle and retry a couple of times.
let title = '', h1 = '', body = '';
for (let attempt = 0; attempt < 8; attempt++) {
  await page.waitForTimeout(3000);
  try { await page.waitForLoadState('networkidle', { timeout: 15000 }); } catch (e) { /* keep going */ }
  title = await page.title().catch(() => '');
  h1 = await page.evaluate(() => (document.querySelector('h1') || {}).textContent || '').catch(() => '');
  body = await page.evaluate(() => document.body ? document.body.innerText.slice(0, 300) : '').catch(() => '');
  if (title.includes('astr') || h1.trim()) { break; }
  if (!/^https?:/.test(page.url())) { break; }
}

console.log('requested :', url);
console.log('final url :', page.url());
console.log('status    :', resp && resp.status());
console.log('title     :', JSON.stringify(title));
console.log('h1        :', JSON.stringify((h1 || '').trim()));
console.log('body head :', JSON.stringify((body || '').replace(/\s+/g, ' ').slice(0, 200)));
console.log('VERDICT   :', (title.includes('astr') || h1.trim()) ? 'PAGE SERVED TO A BROWSER' : 'NOT CONFIRMED (challenge or empty)');
await browser.close();
