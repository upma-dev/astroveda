import dns from 'dns';
import mongoose from 'mongoose';
import { config } from './env.js';

export const connectDB = async () => {
  // Some networks block SRV lookups needed by mongodb+srv:// URIs; DNS_SERVERS=8.8.8.8,1.1.1.1 works around that.
  if (process.env.DNS_SERVERS) dns.setServers(process.env.DNS_SERVERS.split(',').map((s) => s.trim()));
  mongoose.set('strictQuery', true);
  await mongoose.connect(config.mongoUri, { dbName: config.mongoDbName });
  console.log(`MongoDB connected (${config.mongoDbName})`);
};

export const disconnectDB = async () => mongoose.disconnect();
