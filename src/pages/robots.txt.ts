import type { APIRoute } from 'astro';

export const GET: APIRoute = ({ site }) => {
  const siteUrl = (site?.toString() || 'https://nu-exam-routine.perfect-prompt.app').replace(/\/$/, '');
  const body = `User-agent: *
Allow: /

# Sitemaps
Sitemap: ${siteUrl}/sitemap-index.xml
`;
  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
