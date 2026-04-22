/** @type {import('next-sitemap').IConfig} */
module.exports = {
  siteUrl: process.env.SITE_URL || 'https://revsmith.ai',
  generateRobotsTxt: false, // We already have a custom robots.txt
  exclude: [
    '/api/*',
    '/dashboard/*',
    '/_next/*',
    '/widget',
    '/widget/*',
    '/server-sitemap.xml',
    // OAuth/Auth callback pages (not for indexing)
    '/confirm-whatsapp-link',
    '/confirm-instagram-link',
    '/confirm-messenger-link',
    // Internal/test pages
    '/sentry-example-page',
    '/sentry-example-page/*',
    '/success', // Post-action redirect page
    // Auth pages
    '/login',
    '/signup',
    '/reset-password',
    '/auth/*',
  ],
  additionalPaths: async (config) => [
    // Add any additional static paths here if needed
  ],
  changefreq: 'daily',
  priority: 0.7,
  sitemapSize: 5000,
  generateIndexSitemap: false,
} 