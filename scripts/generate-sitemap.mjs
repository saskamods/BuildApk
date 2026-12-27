import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve(process.cwd(), 'dist');
const rawSiteUrl = (process.env.SITE_URL || '').trim();
const siteUrl = rawSiteUrl.replace(/\/+$/, '');
const today = new Date().toISOString().slice(0, 10);

const routes = [
  { path: '/', changefreq: 'weekly', priority: '1.0' },
  { path: '/panduan', changefreq: 'weekly', priority: '0.9' },
  { path: '/faq', changefreq: 'monthly', priority: '0.8' },
  { path: '/tentang-kami', changefreq: 'monthly', priority: '0.8' },
  { path: '/kebijakan-privasi', changefreq: 'monthly', priority: '0.8' },
  { path: '/syarat-ketentuan', changefreq: 'monthly', priority: '0.7' },
  { path: '/disclaimer', changefreq: 'monthly', priority: '0.7' },
  { path: '/kontak', changefreq: 'monthly', priority: '0.8' },
];

if (!fs.existsSync(distDir)) {
  console.error('Folder dist/ tidak ditemukan. Jalankan npm run build terlebih dahulu.');
  process.exit(1);
}

const indexHtmlPath = path.join(distDir, 'index.html');

if (siteUrl) {
  const xmlLines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...routes.flatMap((route) => [
      '  <url>',
      `    <loc>${siteUrl}${route.path}</loc>`,
      `    <lastmod>${today}</lastmod>`,
      `    <changefreq>${route.changefreq}</changefreq>`,
      `    <priority>${route.priority}</priority>`,
      '  </url>',
    ]),
    '</urlset>',
    '',
  ];
  fs.writeFileSync(path.join(distDir, 'sitemap.xml'), xmlLines.join('\n'), 'utf8');

  const robotsContent = [
    'User-agent: Mediapartners-Google',
    'Allow: /',
    '',
    'User-agent: AdsBot-Google',
    'Allow: /',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    '',
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsContent, 'utf8');

  if (fs.existsSync(indexHtmlPath)) {
    const html = fs.readFileSync(indexHtmlPath, 'utf8');
    const updatedHtml = html.replace(/https:\/\/username\.github\.io/g, siteUrl);
    fs.writeFileSync(indexHtmlPath, updatedHtml, 'utf8');
  }

  console.log(`sitemap.xml & robots.txt diperbarui untuk: ${siteUrl}`);
} else {
  console.log('SITE_URL tidak disetel; melewati penimpaan sitemap.xml.');
}

// GitHub Pages SPA fallback agar rute seperti /panduan, /faq, /kontak tetap termuat
if (fs.existsSync(indexHtmlPath)) {
  fs.copyFileSync(indexHtmlPath, path.join(distDir, '404.html'));
}
