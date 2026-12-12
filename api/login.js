import {
  handler, getCandidates, getVotes, getClaims, getDevs, setClaim, releaseClaim, deviceId, readBody,
} from '../lib/store.js';

// POST /api/login  {action:'login', vid} | {action:'logout'}
// A person logs in by choosing their name. The name is then locked to this device.
export default handler(async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const dev = deviceId(req);
  if (!dev) return res.status(400).json({ error: 'device' });
  const b = readBody(req);
  const [cands, votes, claims, devs] = await Promise.all([getCandidates(), getVotes(), getClaims(), getDevs()]);
  const current = devs[dev] && claims[devs[dev]] === dev ? devs[dev] : null;

  if (b.action === 'logout') {
    if (current && votes[current]) return res.status(409).json({ error: 'voted' });
    if (current) await releaseClaim(current);
    return res.json({ ok: true });
  }

  const person = cands.find((c) => c.id === b.vid);
  if (!person) return res.status(400).json({ error: 'person' });
  if (current === person.id) return res.json({ ok: true, me: person.id });
  if (current && votes[current]) {
    const name = cands.find((c) => c.id === current)?.n || '';
    return res.status(409).json({ error: 'device_used', name });
  }
  if (claims[person.id] && claims[person.id] !== dev) return res.status(409).json({ error: 'taken' });
  if (current) await releaseClaim(current);
  await setClaim(person.id, dev);
  res.json({ ok: true, me: person.id });
});
