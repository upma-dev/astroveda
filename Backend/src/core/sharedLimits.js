/** With several processes, try-limits are counted in Redis so they are one limit, not one per process. */
import { RedisStore } from 'rate-limit-redis';
import { createClient } from 'redis';
import '../config/env.js'; // loads .env

let ready = null;
const connect = () => (ready ||= (async () => {
  const client = createClient({ url: process.env.REDIS_URL });
  client.on('error', (e) => console.error('redis:', e.message));
  await client.connect();
  return client;
})());

/** Spread into rateLimit({...}). Without REDIS_URL it adds nothing and the limit stays in memory. */
export const shared = (name) => (process.env.REDIS_URL
  ? { store: new RedisStore({ prefix: `limit:${name}:`, sendCommand: async (...args) => (await connect()).sendCommand(args) }), passOnStoreError: true }
  : {});
