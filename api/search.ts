import { VercelRequest, VercelResponse } from '@vercel/node';
import { getAdapterForUrl } from '../lib/scrapers';
import { cacheGet, cacheSet } from '../lib/cache';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const q = String(req.query.q || '');
  const cacheKey = `search:${q}:${req.url}`;
  const cached = await cacheGet(cacheKey);
  if (cached) return res.status(200).setHeader('content-type', 'application/json').send(cached);

  const source = String(req.query.source || 'baca.louiv.me');
  const adapter = getAdapterForUrl(source);
  if (!adapter) return res.status(400).json({ error: 'no adapter for source' });

  try {
    if (!adapter.search) return res.status(400).json({ error: 'adapter does not support search' });
    const results = await adapter.search(q, { query: req.query });
    const body = JSON.stringify(results);
    await cacheSet(cacheKey, body, 60);
    return res.status(200).json(results);
  } catch (err: any) {
    console.error('search handler error', err);
    return res.status(502).json({ error: 'upstream error', details: String(err) });
  }
}
