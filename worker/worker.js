const GIFS_JSON_URL =
  'https://raw.githubusercontent.com/Andr3Dav1d/Andr3Dav1d/main/assets/gifs.json';
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes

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

function redirectResponse(location) {
  return new Response(null, {
    status: 302,
    headers: {
      Location: location,
      'Cache-Control': 'no-cache, no-store, must-revalidate, max-age=0',
    },
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const current = await getCurrentAsset();

    if (url.pathname === '/gif') {
      return redirectResponse(current.url);
    }

    if (url.pathname === '/badge') {
      const params = new URLSearchParams(url.searchParams);
      params.set('color', current.color);
      if (!params.has('logoColor')) params.set('logoColor', 'white');
      if (!params.has('style')) params.set('style', 'for-the-badge');

      return redirectResponse(`https://img.shields.io/static/v1?${params.toString()}`);
    }

    return new Response('Use /gif or /badge', { status: 404 });
  },
};
