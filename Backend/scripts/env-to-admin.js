/**
 * One time: copies the admin-manageable keys from .env into the admin panel's store (encrypted, in the database),
 * checks they read back the same, then moves them out of .env into .env.moved (still encrypted, kept as a backup).
 * node scripts/env-to-admin.js
 */
import fs from 'node:fs';
import dotenv from 'dotenv';
import dns from 'node:dns';
import mongoose from 'mongoose';
import { config } from '../src/config/env.js';
import { ENV_KEYS, saveEnv, listEnv, resealAll } from '../src/core/system/envSettings.js';

const values = Object.fromEntries(ENV_KEYS.filter((k) => process.env[k.key]).map((k) => [k.key, process.env[k.key]]));
if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(',').map((s) => s.trim()));
await mongoose.connect(config.mongoUri, { dbName: config.mongoDbName });
await resealAll(); // values saved earlier are re-locked with ENV_ENCRYPTION_KEY
await saveEnv(values);
const back = await listEnv();
const missing = Object.keys(values).filter((k) => back.find((r) => r.key === k)?.source !== 'admin');
if (missing.length) { console.error('Not saved, .env left as it is:', missing.join(', ')); process.exit(1); }

const raw = fs.readFileSync('.env', 'utf8');
const nl = raw.includes('\r\n') ? '\r\n' : '\n';
const moved = [];
const kept = raw.split(/\r?\n/).filter((line) => {
  const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)=/);
  if (m && values[m[1]] !== undefined) { moved.push(line); return false; }
  return true;
});
const old = fs.existsSync('.env.moved') ? fs.readFileSync('.env.moved', 'utf8').replace(/\s*$/, nl) : `# Moved to Admin > Global > Env keys. Kept as a backup only (values are still encrypted).${nl}`;
fs.writeFileSync('.env.moved', old + moved.join(nl) + nl);
fs.writeFileSync('.env', kept.join(nl));
console.log(`Saved ${Object.keys(values).length} key(s) in the admin panel and moved them out of .env: ${Object.keys(values).join(', ')}`);
await mongoose.disconnect();
