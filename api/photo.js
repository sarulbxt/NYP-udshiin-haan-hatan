import { getPhoto } from '../lib/store.js';

// GET /api/photo?id=<uuid> — serves an uploaded nominee photo.
export default async function photo(req, res) {
  const id = String(req.query.id || '');
  if (!/^[a-f0-9-]{36}$/.test(id)) return res.status(400).end();
  try {
    const data = await getPhoto(id);
    const m = typeof data === 'string' && data.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/);
    if (!m) return res.status(404).end();
    res.setHeader('Content-Type', m[1]);
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    res.status(200).send(Buffer.from(m[2], 'base64'));
  } catch (e) {
    console.error(e);
    res.status(500).end();
  }
}
