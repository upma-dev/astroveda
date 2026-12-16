import bcrypt from 'bcryptjs';
import { config } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { Admin } from '../src/core/admin/admin.model.js';

const email = (process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.SEED_ADMIN_PASSWORD || '';

if (!email || !password) {
  console.error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in Backend/.env first.');
  process.exit(1);
}

await connectDB();
const passwordHash = await bcrypt.hash(password, config.bcryptSaltRounds);
await Admin.findOneAndUpdate({ email }, { $set: { name: 'Super Admin', passwordHash, isActive: true } }, { upsert: true });
console.log(`Admin ready: ${email}`);
await disconnectDB();
