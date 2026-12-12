import crypto from 'node:crypto';
import {
  handler, isAdmin, readBody, getCandidates, saveCandidates, getSettings, saveSettings,
  resetVotes, savePhoto, deletePhoto, releaseClaim,
} from '../lib/store.js';

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const PHOTO_ID = /^[a-f0-9-]{36}$/;

// POST /api/admin  {action, ...}  — needs the x-admin header (ADMIN_PASSWORD).
export default handler(async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!process.env.ADMIN_PASSWORD) return res.status(500).json({ error: 'no_password_set' });
  if (!isAdmin(req)) return res.status(401).json({ error: 'auth' });
  const b = readBody(req);

  switch (b.action) {
    case 'login':
      return res.json({ ok: true });

    case 'settings': {
      const cur = await getSettings();
      const next = {
        open: typeof b.open === 'boolean' ? b.open : cur.open,
        reveal: typeof b.reveal === 'boolean' ? b.reveal : cur.reveal,
      };
      if (next.open) next.reveal = false; // results can only be shown after voting closes
      await saveSettings(next);
      return res.json({ ok: true, settings: next });
    }

    case 'save': {
      const c = b.candidate || {};
      const list = await getCandidates();
      const item = {
        id: /^[\w-]{1,40}$/.test(c.id || '') ? c.id : 'c' + crypto.randomUUID().slice(0, 8),
        n: str(c.n, 80),
        r: str(c.r, 120),
        c: str(c.c, 80),
        g: c.g === 'queen' ? 'queen' : 'king',
        p: PHOTO_ID.test(c.p || '') ? c.p : '',
      };
      const order = Number(c.o);
      if (c.o !== undefined && c.o !== null && Number.isFinite(order)) item.o = order;
      if (!item.n) return res.status(400).json({ error: 'name' });
      const i = list.findIndex((x) => x.id === item.id);
      if (i >= 0) {
        if (list[i].p && list[i].p !== item.p) await deletePhoto(list[i].p);
        list[i] = { ...list[i], ...item };
      } else {
        if (item.o === undefined) item.o = Math.max(0, ...list.map((x) => Number(x.o) || 0)) + 1;
        list.push(item);
      }
      await saveCandidates(list);
      return res.json({ ok: true, id: item.id });
    }

    case 'delete': {
      const list = await getCandidates();
      const gone = list.find((x) => x.id === b.id);
      if (!gone) return res.json({ ok: true });
      await saveCandidates(list.filter((x) => x.id !== b.id));
      if (gone.p) await deletePhoto(gone.p);
      return res.json({ ok: true });
    }

    case 'reset':
      await resetVotes();
      return res.json({ ok: true });

    case 'release':
      if (typeof b.id !== 'string') return res.status(400).json({ error: 'id' });
      await releaseClaim(b.id);
      return res.json({ ok: true });

    case 'upload': {
      const data = String(b.data || '');
      if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(data)) return res.status(400).json({ error: 'format' });
      if (data.length > 900_000) return res.status(413).json({ error: 'too_big' });
      const id = crypto.randomUUID();
      await savePhoto(id, data);
      return res.json({ ok: true, id });
    }

    default:
      return res.status(400).json({ error: 'action' });
  }
});
