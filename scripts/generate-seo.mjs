import { mkdir, writeFile } from 'node:fs/promises';

export async function generateSeoFiles(
  outputDirectory = 'dist',
  siteUrlValue = process.env.SITE_URL?.trim()
) {
  const configured = siteUrlValue?.trim();
  if (!configured) {
    throw new Error('SITE_URL is required to generate robots.txt and sitemap.xml.');
  }

  const siteUrl = new URL(configured);
  if (
    siteUrl.protocol !== 'https:' ||
    siteUrl.pathname !== '/' ||
    siteUrl.search ||
    siteUrl.hash ||
    siteUrl.username ||
    siteUrl.password
  ) {
    throw new Error('SITE_URL must be an HTTPS origin only.');
  }

  await mkdir(outputDirectory, { recursive: true });
  const sitemapPaths = ['/', '/lab', '/agent'];
  const urls = sitemapPaths
    .map((path) => {
      const location = new URL(path, siteUrl.origin).href;
      return `  <url><loc>${location}</loc></url>`;
    })
    .join('\n');
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  const robots = `User-agent: *\nAllow: /\nDisallow: /privacy\nDisallow: /terms\nSitemap: ${siteUrl.origin}/sitemap.xml\n`;

  await writeFile(`${outputDirectory}/sitemap.xml`, sitemap);
  await writeFile(`${outputDirectory}/robots.txt`, robots);
  return { sitemapPaths, siteUrl: siteUrl.origin };
}
