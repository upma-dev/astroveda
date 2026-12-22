/**
 * node scripts/env-crypt.js encrypt [file]   encrypt every plain value in the .env file (default .env)
 * node scripts/env-crypt.js decrypt [file]   turn them back into plain values
 * The key is ENV_ENCRYPTION_KEY, read from that same file. Comments, blank lines and the key itself are left as they are.
 */
import fs from 'node:fs';
import dotenv from 'dotenv';
import { PREFIX, KEY_NAME, encryptValue, decryptValue } from '../src/config/envCrypto.js';

const [mode, file = '.env'] = process.argv.slice(2);
if (!['encrypt', 'decrypt'].includes(mode)) { console.error('Usage: node scripts/env-crypt.js encrypt|decrypt [file]'); process.exit(1); }
const text = fs.readFileSync(file, 'utf8');
const key = dotenv.parse(text)[KEY_NAME];
let changed = 0;
const out = text.split(/\r?\n/).map((line) => {
  const m = line.match(/^(\s*)([A-Za-z_][A-Za-z0-9_]*)=(.*)$/);
  if (!m || m[2] === KEY_NAME) return line;
  const value = dotenv.parse(`${m[2]}=${m[3]}`)[m[2]] ?? '';
  if (mode === 'encrypt') {
    if (!value || value.startsWith(PREFIX)) return line;
    changed++;
    return `${m[1]}${m[2]}=${encryptValue(value, key)}`;
  }
  if (!value.startsWith(PREFIX)) return line;
  changed++;
  const plain = decryptValue(value, key);
  return `${m[1]}${m[2]}=${/[\s#"'`]/.test(plain) ? JSON.stringify(plain) : plain}`;
});
fs.writeFileSync(file, out.join(text.includes('\r\n') ? '\r\n' : '\n'));
console.log(`${mode}ed ${changed} value(s) in ${file}`);
