import crypto from 'node:crypto';
import { Redis } from '@upstash/redis';
import { DEFAULT_CANDIDATES } from './defaults.js';

let client;

// In-memory store, only for local testing with MEMORY_DB=1. Never used in production.
function memoryStore() {
  const m = globalThis.__voteMem || (globalThis.__voteMem = new Map());
  return {
    async get(k) { return m.has(k) ? m.get(k) : null; },
    async set(k, v) { m.set(k, v); return 'OK'; },
    async del(k) { m.delete(k); return 1; },
    async hset(k, o) { const h = m.get(k) || {}; Object.assign(h, o); m.set(k, h); return 1; },
    async hgetall(k) { const h = m.get(k); return h && Object.keys(h).length ? { ...h } : null; },
  };
}

export function db() {
  if (client) return client;
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (url && token) client = new Redis({ url, token, automaticDeserialization: false });
  else if (process.env.MEMORY_DB === '1') client = memoryStore();
  else throw new Error('NO_DB');
  return client;
}

const parse = (s, fallback) => {
  if (s == null) return fallback;
  if (typeof s !== 'string') return s;
  try { return JSON.parse(s); } catch { return fallback; }
};

export async function getCandidates() {
  const s = await db().get('candidates');
  if (s == null) {
    await db().set('candidates', JSON.stringify(DEFAULT_CANDIDATES));
    return DEFAULT_CANDIDATES;
  }
  return parse(s, []);
}
export const saveCandidates = (list) => db().set('candidates', JSON.stringify(list));

export async function getSettings() {
  const s = parse(await db().get('settings'), {});
  return { open: s.open !== false, reveal: s.reveal === true };
}
export const saveSettings = (s) => db().set('settings', JSON.stringify({ open: !!s.open, reveal: !!s.reveal }));

export async function getVotes() {
  const h = (await db().hgetall('votes')) || {};
  const out = {};
  for (const [k, v] of Object.entries(h)) out[k] = parse(v, {});
  return out;
}
export const setVote = (dev, v) => db().hset('votes', { [dev]: JSON.stringify(v) });
export const resetVotes = () => db().del('votes');

export const savePhoto = (id, dataUrl) => db().set('photo:' + id, dataUrl);
export const getPhoto = (id) => db().get('photo:' + id);
export const deletePhoto = (id) => db().del('photo:' + id);

// ---- request helpers ----
export function isAdmin(req) {
  const pw = process.env.ADMIN_PASSWORD;
  let given = '';
  try { given = decodeURIComponent(String(req.headers['x-admin'] || '')); } catch { return false; }
  if (!pw || !given) return false;
  const a = crypto.createHash('sha256').update(pw).digest();
  const b = crypto.createHash('sha256').update(given).digest();
  return crypto.timingSafeEqual(a, b);
}

export function deviceId(req) {
  const d = String(req.headers['x-device'] || '');
  return /^[A-Za-z0-9-]{16,64}$/.test(d) ? d : null;
}

export function readBody(req) {
  const b = req.body;
  if (b && typeof b === 'object') return b;
  if (typeof b === 'string') { try { return JSON.parse(b); } catch { return {}; } }
  return {};
}

export function handler(fn) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      await fn(req, res);
    } catch (e) {
      if (e && e.message === 'NO_DB') return res.status(500).json({ error: 'no_db' });
      console.error(e);
      res.status(500).json({ error: 'server' });
    }
  };
}

export function tally(cands, votes) {
  const out = {};
  const counted = new Set();
  for (const [g, key] of [['king', 'k'], ['queen', 'q']]) {
    const counts = {};
    cands.filter((c) => c.g === g).forEach((c) => { counts[c.id] = 0; });
    let n = 0;
    for (const [dev, v] of Object.entries(votes)) {
      if (v && Object.hasOwn(counts, v[key])) { counts[v[key]]++; n++; counted.add(dev); }
    }
    out[g] = { counts, n };
  }
  out.voters = counted.size;
  return out;
}
