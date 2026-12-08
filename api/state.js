import { handler, getCandidates, getSettings, getVotes, isAdmin, deviceId, tally } from '../lib/store.js';

// GET /api/state — everything the page needs, polled every few seconds.
export default handler(async (req, res) => {
  const [candidates, settings, votes] = await Promise.all([getCandidates(), getSettings(), getVotes()]);
  const admin = isAdmin(req);
  const dev = deviceId(req);
  const mine = dev && votes[dev];
  const t = tally(candidates, votes);
  const out = {
    candidates,
    settings,
    admin,
    voters: t.voters, // people whose vote counts toward a current nominee
    myVote: mine ? { k: mine.k || null, q: mine.q || null } : null,
  };
  // Results stay hidden from everyone but the organizer until voting is closed AND revealed.
  if ((settings.reveal && !settings.open) || admin) out.results = { king: t.king, queen: t.queen };
  res.status(200).json(out);
});
