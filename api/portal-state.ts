import fs from 'fs';
import type { IncomingMessage, ServerResponse } from 'http';
import path from 'path';

interface SharedStorePayload {
  updatedAt: number;
  updatedBy?: string;
  data: Record<string, unknown>;
}

const STORE_KEY = 'jacvip:portal-store';
const TMP_STORE_FILE = path.join('/tmp', 'jacvip-portal-store.json');

function sendJson(res: ServerResponse, statusCode: number, body: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.end(JSON.stringify(body));
}

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

async function loadFromRedis(url: string, token: string): Promise<SharedStorePayload | null> {
  const response = await fetch(`${url}/get/${encodeURIComponent(STORE_KEY)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!response.ok) {
    throw new Error(`Redis GET failed with status ${response.status}`);
  }
  const json = (await response.json()) as { result?: string | null };
  if (!json.result) return null;
  return JSON.parse(json.result) as SharedStorePayload;
}

async function saveToRedis(url: string, token: string, payload: SharedStorePayload): Promise<void> {
  const response = await fetch(`${url}/set/${encodeURIComponent(STORE_KEY)}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'text/plain; charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Redis SET failed with status ${response.status}`);
  }
}

function loadFromTmp(): SharedStorePayload | null {
  try {
    if (!fs.existsSync(TMP_STORE_FILE)) return null;
    const raw = fs.readFileSync(TMP_STORE_FILE, 'utf-8');
    if (!raw.trim()) return null;
    return JSON.parse(raw) as SharedStorePayload;
  } catch {
    return null;
  }
}

function saveToTmp(payload: SharedStorePayload): void {
  const tmpFile = `${TMP_STORE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(payload), 'utf-8');
  fs.renameSync(tmpFile, TMP_STORE_FILE);
}

async function loadStore(): Promise<SharedStorePayload | null> {
  const redis = getRedisConfig();
  if (redis) {
    return loadFromRedis(redis.url, redis.token);
  }
  return loadFromTmp();
}

async function saveStore(payload: SharedStorePayload): Promise<void> {
  const redis = getRedisConfig();
  if (redis) {
    await saveToRedis(redis.url, redis.token, payload);
    return;
  }
  saveToTmp(payload);
}

function readRawBody(req: IncomingMessage, maxBytes = 25 * 1024 * 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;
    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf-8')));
    req.on('error', reject);
  });
}

type VercelLikeRequest = IncomingMessage & { body?: unknown };

export default async function handler(req: VercelLikeRequest, res: ServerResponse) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.end();
    return;
  }

  if (req.method === 'GET') {
    try {
      const stored = await loadStore();
      sendJson(res, 200, stored ?? { updatedAt: 0, data: null });
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Failed to load state',
      });
    }
    return;
  }

  if (req.method === 'POST') {
    try {
      let parsed: { data?: Record<string, unknown>; updatedBy?: string } | null = null;
      if (req.body && typeof req.body === 'object') {
        parsed = req.body as { data?: Record<string, unknown>; updatedBy?: string };
      } else if (typeof req.body === 'string') {
        parsed = JSON.parse(req.body) as { data?: Record<string, unknown>; updatedBy?: string };
      } else {
        const rawBody = await readRawBody(req);
        parsed = JSON.parse(rawBody) as { data?: Record<string, unknown>; updatedBy?: string };
      }

      if (!parsed || typeof parsed.data !== 'object' || parsed.data === null) {
        sendJson(res, 400, { error: 'Invalid payload' });
        return;
      }

      const existing = await loadStore();
      const mergedData = {
        ...(existing?.data ?? {}),
        ...parsed.data,
      };
      const nextPayload: SharedStorePayload = {
        updatedAt: Date.now(),
        updatedBy: parsed.updatedBy,
        data: mergedData,
      };

      await saveStore(nextPayload);
      sendJson(res, 200, { ok: true, updatedAt: nextPayload.updatedAt });
    } catch (err) {
      sendJson(res, 500, {
        error: err instanceof Error ? err.message : 'Failed to save state',
      });
    }
    return;
  }

  sendJson(res, 405, { error: 'Method not allowed' });
}
