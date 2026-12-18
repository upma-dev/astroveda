/**
 * Translates the fixed text of the user app once, with the app's AI key, into Frontend/src/i18n/<code>.json.
 * Only text written in our own source files is sent: no user data. Run again after adding screens; only new text is asked.
 *   cd Backend && node scripts/translate-ui.mjs hi Hindi
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { completeText } from '../src/modules/assistant/assistant.controller.js';
import { googleTranslate } from '../src/core/googleTranslate.js';

const [code = 'hi', language = 'Hindi'] = process.argv.slice(2);
const SRC = '../Frontend/src';
const OUT = `${SRC}/i18n/${code}.json`;
// which screens: by default the user app; add `all` to also include the partner and admin panels
const PLACES = ['modules/User', 'modules/chat', 'modules/call', 'shared/components', 'realtime', ...(process.argv[4] === 'all' ? ['modules/Vendor', 'core/components', 'modules/Astrology', 'modules/Global', 'modules/Ecommerce'] : [])];

const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : /\.jsx?$/.test(f.name) ? [join(dir, f.name)] : []));
const PATTERNS = [
  /[>}]([^<>{}=;`|]{2,160}?)(?=[<{])/g, // text between tags
  /\b(?:placeholder|title|aria-label|label|subtitle|alt|lead)="([^"{}]{2,160})"/g,
  /\b(?:label|title|sub|topic|hint|badge)\s*:\s*'([^'{}]{2,160})'/g,
  /['"]([A-Z][^'"{}<>=;\\/_]{2,80})['"]/g, // headings and button words kept in lists
];
const found = new Set();
for (const file of PLACES.flatMap((p) => files(join(SRC, p)))) {
  const source = readFileSync(file, 'utf8').replace(/^\s*(import|\/\/|\/?\*).*$/gm, '');
  for (const re of PATTERNS) {
    for (const m of source.matchAll(re)) {
      const t = m[1].replace(/\s+/g, ' ').trim();
      if (/[A-Za-z]{2}/.test(t) && !/&&|\?\?|\(\)|\.\w+\(|^[a-z]+[A-Z]|^[a-z-]+$|[[\]]|^\)|\bconst\b|\breturn\b/.test(t)) found.add(t);
    }
  }
}

const BLOCKS = { hi: [0x900, 0x97f], mr: [0x900, 0x97f], bn: [0x980, 0x9ff], as: [0x980, 0x9ff], pa: [0xa00, 0xa7f], gu: [0xa80, 0xaff], or: [0xb00, 0xb7f], ta: [0xb80, 0xbff], te: [0xc00, 0xc7f], kn: [0xc80, 0xcff], ml: [0xd00, 0xd7f], ur: [0x600, 0x6ff] };
// Indian letters of another language (the danda signs are shared by all)
const foreign = (v) => [...v].some((c) => { const n = c.codePointAt(0); const [a, z] = BLOCKS[code] || [0, 0]; return n >= 0x900 && n <= 0xd7f && n !== 0x964 && n !== 0x965 && !(n >= a && n <= z); });
const done = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
const missing = [...found].filter((t) => !(t in done)).sort();
console.log(`${found.size} texts, ${missing.length} to translate`);
const batches = Array.from({ length: Math.ceil(missing.length / 90) }, (_, i) => missing.slice(i * 90, i * 90 + 90));

const translate = async (batch) => {
  const text = await completeText({
    system: `Translate the user-interface texts of an Indian astrology and shopping app into simple, everyday ${language}. Keep brand names (Astro Samadhan, Samadhan), numbers, ₹ and emoji. If an item is program code or not something a person reads, leave it out. Reply with only a JSON object: keys are the exact English texts, values the translations.`,
    prompt: JSON.stringify(batch),
    maxTokens: 12000,
  });
  try {
    let got;
    try { got = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1)); } catch { got = await googleTranslate(batch, code); }
    if (!Object.keys(got).length) throw new Error('nothing');
    for (const [k, v] of Object.entries(got)) if (batch.includes(k) && typeof v === 'string' && v.trim() && !foreign(v)) done[k] = v.trim();
    writeFileSync(OUT, `${JSON.stringify(done, null, 1)}\n`);
  } catch { console.log('one batch failed; run the script again for it'); }
};
for (let i = 0; i < batches.length; i += 3) await Promise.all(batches.slice(i, i + 3).map(translate));
console.log(`${Object.keys(done).length} translations in ${OUT}`);
process.exit(0);
