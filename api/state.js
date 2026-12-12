import {
  handler, getCandidates, getSettings, getVotes, getClaims, getDevs, whoIs, isAdmin, deviceId, tally,
} from '../lib/store.js';

// GET /api/state — everything the page needs, polled every few seconds.
export default handler(async (req, res) => {
  const [candidates, settings, votes, claims, devs] = await Promise.all([
    getCandidates(), getSettings(), getVotes(), getClaims(), getDevs(),
  ]);
  const admin = isAdmin(req);
  const me = whoIs(deviceId(req), claims, devs);
  const mine = me && votes[me];
  const t = tally(candidates, votes);
  const out = {
    candidates,
    settings,
    admin,
    me, // the person this phone is logged in as
    voters: t.voters, // people whose vote counts toward a current nominee
    myVote: mine ? { k: mine.k || null, q: mine.q || null } : null,
  };
  // Results stay hidden from everyone but the organizer until voting is closed AND revealed.
  if ((settings.reveal && !settings.open) || admin) out.results = { king: t.king, queen: t.queen };
  // Organizer sees who has logged in / voted (not what they voted).
  if (admin) out.people = candidates.map((c) => ({ id: c.id, claimed: !!claims[c.id], voted: !!votes[c.id] }));
  res.status(200).json(out);
});
