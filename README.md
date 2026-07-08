louiv API (Sansekai-compatible) prototype

This folder contains Vercel serverless functions and pluggable scraper adapters.

Install dependencies (from repo root):

```bash
# from repo root
npm install ioredis
# add cheerio/undici if you implement real scrapers
npm install cheerio undici
```

Environment variables (set in Vercel):
- `REDIS_URL` (optional) - Redis connection string for caching and rate-limits
- `SANSEKAI_BASE_URL` (optional) - not used for scrapers, kept for compatibility

Files created:
- `api/api/anime/[...path].ts` - serverless function
- `api/api/komik/[...path].ts`
- `api/api/search.ts`
- `api/api/chapters/[...path].ts`
- `api/lib/scrapers.ts` - adapter registry (stubs)
- `api/lib/cache.ts` - Redis/in-memory cache helper
- `api/vercel.json` - function config

Next steps to finish:
1. Implement real adapters in `api/lib/scrapers.ts` using `cheerio` or `undici`.
2. Add Redis `REDIS_URL` in Vercel for caching and persistent rate-limits.
3. Add a rate-limiter middleware (Redis token bucket) to protect scrapers.
4. Deploy to Vercel and add domain `api.louiv.me`.

If you want, I can implement one real adapter now for `baca.louiv.me` or `otakudesu.blog` — tell me which.
