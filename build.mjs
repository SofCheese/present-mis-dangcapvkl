import fs from 'node:fs';
import path from 'node:path';

const root = 'C:\\Users\\admin\\.gemini\\antigravity\\scratch\\mis-chapter1-presentation';
const src = path.join(root, 'src');
const outFile = path.join(root, 'MIS_Chapter_1_Presentation.html');
const brainCopy = 'C:\\Users\\admin\\.gemini\\antigravity\\brain\\577f944c-2594-4b60-986f-01cdc598b8d0\\MIS_Chapter_1_Presentation.html';

const shell = fs.readFileSync(path.join(src, 'shell.html'), 'utf8');
const fonts = fs.readFileSync(path.join(src, 'fonts.css'), 'utf8');
const style = fs.readFileSync(path.join(src, 'style.css'), 'utf8');
const slidesA = fs.readFileSync(path.join(src, 'slides_a.html'), 'utf8');
const slidesB = fs.readFileSync(path.join(src, 'slides_b.html'), 'utf8');
const appJs = fs.readFileSync(path.join(src, 'app.js'), 'utf8');
const assets = JSON.parse(fs.readFileSync(path.join(src, 'assets.json'), 'utf8'));

let slides = slidesA + '\n' + slidesB;

// Inject image data URIs and attributions
slides = slides.replace(/\{\{IMG:([a-z0-9_]+)\}\}/gi, (_, key) => {
  if (!assets[key]) throw new Error('Missing image asset: ' + key);
  return assets[key].dataUri;
});
slides = slides.replace(/\{\{CREDIT:([a-z0-9_]+)\}\}/gi, (_, key) => {
  if (!assets[key]) throw new Error('Missing credit for asset: ' + key);
  return assets[key].credit;
});

const html = shell
  .replace('{{FONTS_CSS}}', () => fonts)
  .replace('{{STYLE_CSS}}', () => style)
  .replace('{{SLIDES_HTML}}', () => slides)
  .replace('{{APP_JS}}', () => appJs);

// Sanity checks
const leftoverTokens = html.match(/\{\{[A-Z]+:[^}]+\}\}/g);
if (leftoverTokens) throw new Error('Unresolved placeholders: ' + leftoverTokens.join(', '));

// Strict question-bank exclusion audit
const forbidden = [
  'CÂU HỎI',
  'Global Population Growth',
  'TikTok livestream',
  'physical movie rental stores',
  'Correct answer:',
  '20-Question QR Mini Game',
  '5 Lecturer Questions',
  'Slower internet speeds on company networks',
  'Disintermediation and network economics',
  'Eliminating government regulation'
];
for (const phrase of forbidden) {
  if (html.toLowerCase().includes(phrase.toLowerCase())) {
    throw new Error('FORBIDDEN question-bank text found: ' + phrase);
  }
}

const slideCount = (html.match(/<section class="slide/g) || []).length;
fs.writeFileSync(outFile, html, 'utf8');
fs.writeFileSync(brainCopy, html, 'utf8');

console.log(`Built ${outFile}`);
console.log(`Copied to ${brainCopy}`);
console.log(`Slides: ${slideCount} | Size: ${(Buffer.byteLength(html, 'utf8') / 1024 / 1024).toFixed(2)} MB | Forbidden scan: CLEAN`);
