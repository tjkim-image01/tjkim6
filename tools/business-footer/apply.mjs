// Run with node tools/business-footer/apply.mjs after changing the addresses.
// Keep contact links in the page HTML, including when JavaScript is off.
import { readFileSync, writeFileSync } from 'node:fs';

const offices = `  <!-- offices:start -->
  <div class="wrap kop-offices" lang="en">
    <address>
      <strong>USA</strong>
      TJ KIM,<br>
      Tmecca, Inc. (USA)<br>
      32 Roberts CT.<br>
      Tenafly, NJ 07670<br>
      MP: <a href="tel:+18186403396">1-818-640-3396</a><br>
      <a href="mailto:tjkim@tmecca.com">tjkim@tmecca.com</a>
    </address>
    <address>
      <strong>Korea</strong>
      TJ KIM<br>
      Tmecca Korea, Inc.<br>
      12 Jeungga-Ro, 2nd Floor<br>
      Seodaemoon-Gu, Seoul, 03698<br>
      Tel: <a href="tel:+8225819962">+82-(0)2-581-9962</a><br>
      Mobile: <a href="tel:+821090650362">+82-10-9065-0362</a>
    </address>
    <div class="kop-members">
      <strong>Memberships</strong>
      A Member of IMCoS (International Map Collector’s Society)<br>
      A Member of ILAB
    </div>
  </div>
  <!-- offices:end -->`;

for (const id of '003 021 022 024 026 027 029 030 032 033 036 037 038 040 041 042 043 047 048 049'.split(' ')) {
  const path = new URL('../../web-project/' + id + '/index.html', import.meta.url);
  const source = readFileSync(path, 'utf8');
  const end = source.lastIndexOf('</footer>');
  if (end === -1) throw new Error('Missing footer in ' + id);
  let html = source.includes('<!-- offices:start -->')
    ? source.replace(/  <!-- offices:start -->[\s\S]*?<!-- offices:end -->/, offices)
    : source.slice(0, end) + offices + '\n' + source.slice(end);
  if (!html.includes('../assets/offices.css')) {
    html = html.replace('</head>', '  <link rel="stylesheet" href="../assets/offices.css">\n</head>');
  }
  if (source !== html) writeFileSync(path, html);
}
