import mongoose from 'mongoose';
import dns from 'node:dns';

const MONGODB_URI = process.env.MONGODB_URI || '';
const MONGODB_DIRECT_URI = (process.env.MONGODB_DIRECT_URI || '').trim();
const MONGODB_DNS_SERVERS = process.env.MONGODB_DNS_SERVERS || '8.8.8.8,1.1.1.1';

let dnsConfigured = false;

if (!MONGODB_URI) {
  // allow dev without env for now; runtime will fail if used without uri
}

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var _mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global._mongooseCache || { conn: null, promise: null };

if (!global._mongooseCache) {
  global._mongooseCache = cached;
}

function configureMongoDns() {
  if (dnsConfigured) return;
  if (!MONGODB_URI.startsWith('mongodb+srv://')) {
    dnsConfigured = true;
    return;
  }

  const servers = MONGODB_DNS_SERVERS
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (servers.length === 0) {
    dnsConfigured = true;
    return;
  }

  try {
    dns.setServers(servers);
  } catch {
    // If custom DNS cannot be set, fallback to system resolver.
  } finally {
    dnsConfigured = true;
  }
}

function isSrvDnsError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /querySrv|ENOTFOUND|ECONNREFUSED/i.test(message);
}

async function buildDirectUriFromSrv(uri: string) {
  if (!uri.startsWith('mongodb+srv://')) return null;

  const parsed = new URL(uri);
  const resolver = new dns.promises.Resolver();
  const servers = MONGODB_DNS_SERVERS
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (servers.length > 0) {
    resolver.setServers(servers);
  }

  const srvRecords = await resolver.resolveSrv(`_mongodb._tcp.${parsed.hostname}`);
  if (srvRecords.length === 0) return null;

  const txtRecords = await resolver.resolveTxt(parsed.hostname).catch(() => [] as string[][]);
  const txtParams = txtRecords.flat().join('&');

  const authMatch = uri.match(/^mongodb\+srv:\/\/([^@/]+)@/);
  const authPart = authMatch ? `${authMatch[1]}@` : '';
  const hosts = srvRecords.map((record) => `${record.name}:${record.port}`).join(',');
  const dbPath = parsed.pathname && parsed.pathname !== '/' ? parsed.pathname : '';
  const mergedParams = new URLSearchParams(txtParams);

  for (const [key, value] of parsed.searchParams.entries()) {
    mergedParams.set(key, value);
  }

  const query = mergedParams.toString();
  return `mongodb://${authPart}${hosts}${dbPath}${query ? `?${query}` : ''}`;
}

async function connectWithFallback() {
  try {
    return await mongoose.connect(MONGODB_URI, { bufferCommands: false });
  } catch (error) {
    if (!MONGODB_URI.startsWith('mongodb+srv://') || !isSrvDnsError(error)) {
      throw error;
    }

    if (MONGODB_DIRECT_URI) {
      return mongoose.connect(MONGODB_DIRECT_URI, { bufferCommands: false });
    }

    const fallbackUri = await buildDirectUriFromSrv(MONGODB_URI);
    if (!fallbackUri) throw error;
    return mongoose.connect(fallbackUri, { bufferCommands: false });
  }
}

export async function connectDB() {
  if (cached.conn) return cached.conn;

  configureMongoDns();

  if (!cached.promise) {
    cached.promise = connectWithFallback();
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    cached.conn = null;
    throw error;
  }
}
