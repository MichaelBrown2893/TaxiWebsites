// Shared by the site (business.ts, the blog's {{price:…}} tokens) and scripts/prices.mjs.

/** Whole pounds as "3", pounds and pence as "2.50". */
export const formatPounds = (amount) => (Number.isInteger(amount) ? String(amount) : amount.toFixed(2));

/** Blog posts write prices as £{{price:Edinburgh Airport}}, so they follow the Sheet. */
export const PRICE_TOKEN = /\{\{price:([^}]+)\}\}/g;

const key = (name) => name.trim().toLowerCase();

/** Every price by lower-case name, as display text, for the blog tokens. */
export function priceLookup(prices) {
  const map = new Map();
  for (const fare of [...prices.airport, ...prices.golf, ...prices.local]) map.set(key(fare.destination), formatPounds(fare.price));
  map.set('meet-and-greet', formatPounds(prices.meetAndGreet));
  map.set('per mile', formatPounds(prices.perMile));
  return (name) => map.get(key(name));
}
