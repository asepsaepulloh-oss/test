/**
 * Pluggable scraper adapters. Implement adapters for each source domain here.
 * For now adapters are stubs returning example shapes. Implement real HTML parsing
 * with cheerio/undici or Playwright where needed.
 */

type Adapter = {
  getLatest?: (opts: any) => Promise<any>;
  getDetail?: (path: string, opts: any) => Promise<any>;
  getKomikLatest?: (opts: any) => Promise<any>;
  getKomikDetail?: (path: string, opts: any) => Promise<any>;
  search?: (q: string, opts: any) => Promise<any>;
  getChapters?: (path: string, opts: any) => Promise<any>;
};

import cheerio from 'cheerio';

const adapters: Record<string, Adapter> = {};

// Helper to fetch HTML
async function fetchHtml(url: string) {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; louiv-scraper)' } });
  if (!res.ok) throw new Error(`fetch failed ${res.status} ${url}`);
  return await res.text();
}

// Adapter for g.shinigami.asia
adapters['g.shinigami.asia'] = {
  getLatest: async () => {
    const base = 'https://g.shinigami.asia/';
    const html = await fetchHtml(base);
    const $ = cheerio.load(html);
    const items: any[] = [];
    // common patterns: articles or post blocks
    $('article, .post, .bs').each((i, el) => {
      const a = $(el).find('a').first();
      const href = a.attr('href') || '';
      const title = $(el).find('h2, .title, .post-title').first().text().trim() || a.attr('title') || a.text().trim();
      const img = $(el).find('img').first().attr('src') || $(el).find('img').first().attr('data-src') || '';
      if (href) items.push({ id: href, title, url: href, poster: img });
    });
    return { items, meta: { source: 'g.shinigami.asia' } };
  },

  getDetail: async (path: string) => {
    const url = path.startsWith('http') ? path : `https://g.shinigami.asia${path}`;
    const html = await fetchHtml(url);
    const $ = cheerio.load(html);
    const title = $('h1.entry-title, h1.post-title, h1').first().text().trim();
    const poster = $('.post-thumbnail img, .wp-manga-cover img, img').first().attr('src') || '';
    const desc = $('.entry-content, .post-content, .summary').first().text().trim() || '';
    return { id: url, title, poster, description: desc, source: 'g.shinigami.asia' };
  },

  search: async (q: string) => {
    const url = `https://g.shinigami.asia/?s=${encodeURIComponent(q)}`;
    const html = await fetchHtml(url);
    const $ = cheerio.load(html);
    const items: any[] = [];
    $('.post, article, .bs').each((i, el) => {
      const a = $(el).find('a').first();
      const href = a.attr('href') || '';
      const title = $(el).find('h2, .title').first().text().trim() || a.text().trim();
      const img = $(el).find('img').first().attr('src') || '';
      if (href) items.push({ id: href, title, url: href, poster: img });
    });
    return { items, query: q };
  },

  getChapters: async (path: string) => {
    const url = path.startsWith('http') ? path : `https://g.shinigami.asia${path}`;
    const html = await fetchHtml(url);
    const $ = cheerio.load(html);
    const chapters: any[] = [];
    // common selector for chapter lists
    $('.wp-manga-chapter a, .chapter-list a, .chapter a').each((i, el) => {
      const a = $(el);
      const href = a.attr('href') || '';
      const title = a.text().trim();
      if (href) chapters.push({ id: href, title, url: href });
    });
    return { chapters };
  },
};

// keep previous stubs for others
adapters['baca.louiv.me'] = {
  getLatest: async () => ({ items: [], meta: {} }),
  getDetail: async (path: string) => ({ id: path, title: 'Stub title', source: 'baca.louiv.me' }),
  getKomikLatest: async () => ({ items: [], meta: {} }),
  getKomikDetail: async (path: string) => ({ id: path, title: 'Komik stub', source: 'baca.louiv.me' }),
  search: async (q: string) => ({ items: [], query: q }),
  getChapters: async (path: string) => ({ chapters: [] }),
};

adapters['otakudesu.blog'] = adapters['baca.louiv.me'];

export function getAdapterForUrl(host: string): Adapter | null {
  return adapters[host] ?? null;
}

export function registerAdapter(host: string, adapter: Adapter) {
  adapters[host] = adapter;
}
