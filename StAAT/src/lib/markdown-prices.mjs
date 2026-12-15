// Replaces {{price:Name}} in blog posts with the current price from src/data/prices.json.
// An unknown name fails the build, so a renamed row in the Sheet can't leave a gap in a post.
// Written for Sätteri, Astro 7's Markdown processor (it takes mdast plugins, not remark ones).
import fs from 'node:fs';
import { defineMdastPlugin } from 'satteri';
import { PRICE_TOKEN, priceLookup } from './prices.mjs';

export const pricesPlugin = () => {
  const prices = JSON.parse(fs.readFileSync(new URL('../data/prices.json', import.meta.url), 'utf8'));
  const lookup = priceLookup(prices);
  return defineMdastPlugin({
    name: 'staat-prices',
    text(node, ctx) {
      if (!node.value.includes('{{price:')) return;
      const value = node.value.replace(PRICE_TOKEN, (_, name) => {
        const price = lookup(name);
        if (price === undefined) throw new Error(`Blog post: no price called "${name}" in src/data/prices.json`);
        return price;
      });
      ctx.replaceNode(node, { type: 'text', value });
    },
  });
};
