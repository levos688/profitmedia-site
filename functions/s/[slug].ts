// Unlisted pages kept in KV, so their content stays out of this repository.
// Add or update: wrangler kv key put "page:<slug>" --path <file.html> --binding DONHIN_AB_STATS --remote
export const onRequestGet = async ({ params, env }: { params: { slug: string }; env: any }) => {
  const html = await env.DONHIN_AB_STATS.get(`page:${params.slug}`);
  if (!html) return new Response('Not found', { status: 404 });
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'Referrer-Policy': 'no-referrer',
    },
  });
};
