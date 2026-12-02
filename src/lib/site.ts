/** Public base URL of the site, used for the sitemap and robots.txt. Set SITE_URL when deploying. */
export const SITE_URL = (process.env.SITE_URL ?? 'http://localhost:3210').replace(/\/$/, '');
