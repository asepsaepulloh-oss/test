import { VercelRequest, VercelResponse } from '@vercel/node';
import { getAdapterForUrl } from '../../lib/scrapers';
import { cacheGet, cacheSet } from '../../lib/cache';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const pathParts = (req.query.path as string[]) || [];
  const path = '/' + pathParts.join('/');
  const cacheKey = `komik:${path}:${req.url}`;

  const cached = await cacheGet(cacheKey);
  if (cached) return res.status(200).setHeader('content-type', 'application/json').send(cached);

  const source = String(req.query.source || 'baca.louiv.me');
  const adapter = getAdapterForUrl(source);
  if (!adapter) return res.status(400).json({ error: 'no adapter for source' });

  try {
    if (path === '/latest' || path.startsWith('/latest')) {
      if (!adapter.getKomikLatest) return res.status(400).json({ error: 'adapter does not support latest' });
      const data = await adapter.getKomikLatest({ query: req.query });
      const body = JSON.stringify(data);
      await cacheSet(cacheKey, body, 60);
      return res.status(200).json(data);
    }

    if (!adapter.getKomikDetail) return res.status(400).json({ error: 'adapter does not support detail' });
    const detail = await adapter.getKomikDetail(path, { query: req.query });
    const body = JSON.stringify(detail);
    await cacheSet(cacheKey, body, 300);
    return res.status(200).json(detail);
  } catch (err: any) {
    console.error('komik handler error', err);
    return res.status(502).json({ error: 'upstream error', details: String(err) });
  }
}
