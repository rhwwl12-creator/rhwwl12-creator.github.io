import type { APIRoute } from 'astro';
import { SITE_CONFIG } from '../config/site';

const routes = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/salary', priority: '0.95', changefreq: 'weekly' },
  { path: '/minimum-wage', priority: '0.95', changefreq: 'weekly' },
  { path: '/freelancer-tax', priority: '0.95', changefreq: 'weekly' },
  { path: '/severance', priority: '0.9', changefreq: 'monthly' },
  { path: '/unemployment', priority: '0.95', changefreq: 'weekly' },
  { path: '/parental-leave', priority: '0.95', changefreq: 'weekly' },
  { path: '/annual-leave', priority: '0.9', changefreq: 'monthly' },
  { path: '/rent-conversion', priority: '0.9', changefreq: 'monthly' },
  { path: '/brokerage-fee', priority: '0.9', changefreq: 'monthly' },
  { path: '/property-tax', priority: '0.95', changefreq: 'weekly' },
  { path: '/finance', priority: '0.9', changefreq: 'monthly' },
  { path: '/about', priority: '0.5', changefreq: 'monthly' },
  { path: '/privacy', priority: '0.4', changefreq: 'yearly' },
  { path: '/terms', priority: '0.4', changefreq: 'yearly' },
];

export const GET: APIRoute = () => {
  const lastmod = new Date().toISOString().split('T')[0];
  const baseUrl = SITE_CONFIG.siteUrl;

  const urls = routes
    .map((route) => {
      const loc = `${baseUrl}${route.path === '/' ? '' : route.path}`;
      return `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
  </url>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
