const GIFS_JSON_URL =
  'https://raw.githubusercontent.com/Andr3Dav1d/Andr3Dav1d/main/assets/gifs.json';
const WINDOW_MS = 7 * 60 * 1000; // 7 minutes

async function getCurrentAsset() {
  const res = await fetch(GIFS_JSON_URL, {
    cf: { cacheTtl: 300, cacheEverything: true },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch gifs.json: ${res.status}`);
  }

  const gifs = await res.json();
  const index = Math.floor(Date.now() / WINDOW_MS) % gifs.length;
  return gifs[index];
}

async function proxyAsset(targetUrl, fallbackContentType) {
  const res = await fetch(targetUrl, {
    cf: { cacheTtl: 300, cacheEverything: true },
  });

  if (!res.ok) {
    return new Response(`Upstream error: ${res.status}`, { status: res.status });
  }

  return new Response(res.body, {
    status: 200,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || fallbackContentType,
      'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0',
    },
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const current = await getCurrentAsset();

    if (url.pathname === '/gif') {
      return proxyAsset(current.url, 'image/gif');
    }

    if (url.pathname === '/badge') {
      const params = new URLSearchParams(url.searchParams);
      params.set('color', current.color);
      if (!params.has('logoColor')) params.set('logoColor', 'white');
      if (!params.has('style')) params.set('style', 'for-the-badge');

      return proxyAsset(`https://img.shields.io/static/v1?${params.toString()}`, 'image/svg+xml');
    }

    if (url.pathname === '/stats' || url.pathname === '/top-langs') {
      const params = new URLSearchParams(url.searchParams);
      params.set('title_color', current.color);

      if (url.pathname === '/stats') {
        params.set('icon_color', current.color);
        params.set('ring_color', current.color);
      }

      const targetPath = url.pathname === '/top-langs' ? '/api/top-langs/' : '/api';
      return proxyAsset(`https://github-stats-extended.vercel.app${targetPath}?${params.toString()}`, 'image/svg+xml');
    }

    return new Response('Use /gif, /badge, /stats or /top-langs', { status: 404 });
  },
};
