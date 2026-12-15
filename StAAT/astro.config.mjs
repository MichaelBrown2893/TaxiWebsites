// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { satteri } from '@astrojs/markdown-satteri';
import { pricesPlugin } from './src/lib/markdown-prices.mjs';

export default defineConfig({
  site: 'https://www.standrewsairporttransfer.co.uk',
  trailingSlash: 'always',
  // one.com doesn't serve the default `_astro` folder (its files all 404), so use a plain name.
  build: { format: 'directory', assets: 'assets' },
  // Blog posts write prices as £{{price:Name}}; this fills them in from src/data/prices.json.
  markdown: { processor: satteri({ mdastPlugins: [pricesPlugin] }) },
  integrations: [
    sitemap({
      filter: (page) => !page.includes('/my-account/') && !page.includes('/terms-and-conditions/'),
    }),
  ],
});
