import { handler, getCandidates, getSettings, setVote, deviceId, readBody } from '../lib/store.js';

// POST /api/vote  {k: kingId|null, q: queenId|null}  — one vote per device, can be changed while open.
export default handler(async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const dev = deviceId(req);
  if (!dev) return res.status(400).json({ error: 'device' });
  const settings = await getSettings();
  if (!settings.open) return res.status(403).json({ error: 'closed' });
  const cands = await getCandidates();
  const b = readBody(req);
  const k = typeof b.k === 'string' ? b.k : null;
  const q = typeof b.q === 'string' ? b.q : null;
  const valid = (id, g) => id === null || cands.some((c) => c.id === id && c.g === g);
  if ((!k && !q) || !valid(k, 'king') || !valid(q, 'queen')) return res.status(400).json({ error: 'choice' });
  await setVote(dev, { k, q, at: Date.now() });
  res.status(200).json({ ok: true });
});
