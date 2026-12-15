// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://www.standrewsairporttransfer.co.uk',
  trailingSlash: 'always',
  // one.com doesn't serve the default `_astro` folder (its files all 404), so use a plain name.
  build: { format: 'directory', assets: 'assets' },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/my-account/') && !page.includes('/terms-and-conditions/'),
    }),
  ],
});
