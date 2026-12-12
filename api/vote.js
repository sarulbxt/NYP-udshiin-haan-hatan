import {
  handler, getCandidates, getSettings, setVote, getClaims, getDevs, whoIs, deviceId, readBody,
} from '../lib/store.js';

// POST /api/vote  {k: kingId|null, q: queenId|null}
// One vote per person (logged in by name). Nobody can vote for themselves. Can be changed while open.
export default handler(async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const [settings, cands, claims, devs] = await Promise.all([getSettings(), getCandidates(), getClaims(), getDevs()]);
  const me = whoIs(deviceId(req), claims, devs);
  if (!me || !cands.some((c) => c.id === me)) return res.status(401).json({ error: 'login' });
  if (!settings.open) return res.status(403).json({ error: 'closed' });
  const b = readBody(req);
  const k = typeof b.k === 'string' ? b.k : null;
  const q = typeof b.q === 'string' ? b.q : null;
  if (k === me || q === me) return res.status(400).json({ error: 'self' });
  const valid = (id, g) => id === null || cands.some((c) => c.id === id && c.g === g);
  if ((!k && !q) || !valid(k, 'king') || !valid(q, 'queen')) return res.status(400).json({ error: 'choice' });
  await setVote(me, { k, q, at: Date.now() });
  res.status(200).json({ ok: true });
});
