import { VercelRequest, VercelResponse } from '@vercel/node';
import { getAdapterForUrl } from '../../lib/scrapers';
import { cacheGet, cacheSet } from '../../lib/cache';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const pathParts = (req.query.path as string[]) || [];
  const path = '/' + pathParts.join('/');
  const cacheKey = `chap:${path}:${req.url}`;

  const cached = await cacheGet(cacheKey);
  if (cached) return res.status(200).setHeader('content-type', 'application/json').send(cached);

  const source = String(req.query.source || 'baca.louiv.me');
  const adapter = getAdapterForUrl(source);
  if (!adapter) return res.status(400).json({ error: 'no adapter for source' });

  try {
    if (!adapter.getChapters) return res.status(400).json({ error: 'adapter does not support chapters' });
    const data = await adapter.getChapters(path, { query: req.query });
    const body = JSON.stringify(data);
    await cacheSet(cacheKey, body, 300);
    return res.status(200).json(data);
  } catch (err: any) {
    console.error('chapters handler error', err);
    return res.status(502).json({ error: 'upstream error', details: String(err) });
  }
}
