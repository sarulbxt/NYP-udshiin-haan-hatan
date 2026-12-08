import { handler, getCandidates, getSettings, getVotes, isAdmin, deviceId, tally } from '../lib/store.js';

// GET /api/state — everything the page needs, polled every few seconds.
export default handler(async (req, res) => {
  const [candidates, settings, votes] = await Promise.all([getCandidates(), getSettings(), getVotes()]);
  const admin = isAdmin(req);
  const dev = deviceId(req);
  const mine = dev && votes[dev];
  const out = {
    candidates,
    settings,
    admin,
    voters: Object.keys(votes).length,
    myVote: mine ? { k: mine.k || null, q: mine.q || null } : null,
  };
  if (settings.reveal || admin) out.results = tally(candidates, votes);
  res.status(200).json(out);
});
