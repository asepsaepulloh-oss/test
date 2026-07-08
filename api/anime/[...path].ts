import { VercelRequest, VercelResponse } from '@vercel/node';
import { getAdapterForUrl } from '../../lib/scrapers';
import { cacheGet, cacheSet } from '../../lib/cache';

const SANSEKAI_COMPAT = true;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const pathParts = (req.query.path as string[]) || [];
  const path = '/' + pathParts.join('/');
  const cacheKey = `anime:${path}:${req.url}`;

  const cached = await cacheGet(cacheKey);
  if (cached) return res.status(200).setHeader('content-type', 'application/json').send(cached);

  // Choose adapter based on query param `source` or default to pluggable adapters
  const source = String(req.query.source || 'baca.louiv.me');
  const adapter = getAdapterForUrl(source);
  if (!adapter) return res.status(400).json({ error: 'no adapter for source' });

  try {
    if (path === '/latest' || path.startsWith('/latest')) {
      if (!adapter.getLatest) return res.status(400).json({ error: 'adapter does not support latest' });
      const data = await adapter.getLatest({ query: req.query });
      const body = JSON.stringify(data);
      await cacheSet(cacheKey, body, 60);
      return res.status(200).json(data);
    }

    // For detail paths like /:id
    if (!adapter.getDetail) return res.status(400).json({ error: 'adapter does not support detail' });
    const detail = await adapter.getDetail(path, { query: req.query });
    const body = JSON.stringify(detail);
    await cacheSet(cacheKey, body, 300);
    return res.status(200).json(detail);
  } catch (err: any) {
    console.error('anime handler error', err);
    return res.status(502).json({ error: 'upstream error', details: String(err) });
  }
}
