// Builds rfid-rodeo.html from src/. No dependencies.
//   node build.mjs           write rfid-rodeo.html
//   node build.mjs --check   fail if rfid-rodeo.html is not what src/ builds
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const VERSION = 'v1.5';
// Run in this order; later files use what earlier ones define.
const SCRIPTS = ['bits.js', 'formats.js', 'calculator.js', 'converter.js', 'parity-tool.js', 'dialog.js', 'identify.js'];

// Browsers turn CRLF into LF before hashing a script, so do the same whatever git checked out.
const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const formats = read('src/formats.json');
JSON.parse(formats); // stop here on a typo
const scripts = ['var FORMATS=' + formats.trim() + ';\n', ...SCRIPTS.map((f) => read('src/' + f))].map((s) => '\n' + s);
if (scripts.some((s) => /<\/script|<!--/i.test(s))) throw new Error('A script would break out of its <script> tag.');

// Only these exact scripts may run, and nothing may be loaded or sent.
// Styles need 'unsafe-inline' because the page uses style attributes.
const csp = [
  "default-src 'none'",
  'script-src ' + scripts.map((s) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`).join(' '),
  "style-src 'unsafe-inline'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

const parts = {
  '@@CSP@@': csp,
  '@@VERSION@@': VERSION,
  '@@STYLE@@': read('src/style.css'),
  '@@SCRIPTS@@': scripts.map((s) => `<script>${s}</script>`).join('\n'),
};
const html = read('src/page.html')
  .replace('<!DOCTYPE html>', '<!DOCTYPE html>\n<!-- Built from src/ by build.mjs. Edit those files, not this one. -->')
  .replace(/@@[A-Z]+@@/g, (mark) => {
    if (!(mark in parts)) throw new Error('Unknown placeholder ' + mark);
    return parts[mark];
  });

if (process.argv.includes('--check')) {
  if (read('rfid-rodeo.html') !== html) {
    console.error('rfid-rodeo.html does not match src/. Run: node build.mjs');
    process.exit(1);
  }
  console.log('rfid-rodeo.html matches src/');
} else {
  writeFileSync(new URL('rfid-rodeo.html', import.meta.url), html);
  console.log(`Wrote rfid-rodeo.html ${VERSION}, ${html.length} characters`);
}
