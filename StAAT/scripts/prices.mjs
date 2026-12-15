#!/usr/bin/env node
// Reads the owner's price list (a Google Sheet published to the web as CSV), checks it, and writes
// src/data/prices.json. If anything in the Sheet looks wrong it changes nothing, explains why, and exits 1.
//
//   npm run prices                  read the Sheet at PRICES_CSV_URL (set in .env.staging locally)
//   npm run prices -- --file x.csv  read a saved copy instead
//   npm run prices -- --check       report what would change, write nothing
//
// A price that moves by more than half in one go is treated as a likely typo (155 → 15) and stops the update,
// unless ALLOW_BIG_CHANGES=true (the "Allow big changes" box when running the GitHub Action by hand).
//
// In GitHub Actions it also writes `changed=true|false` to $GITHUB_OUTPUT and a summary to $GITHUB_STEP_SUMMARY.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRICE_TOKEN, formatPounds } from '../src/lib/prices.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pricesPath = path.join(root, 'src/data/prices.json');
const farePagesPath = path.join(root, 'src/data/fare-pages.json');
const contentDir = path.join(root, 'src/content');

const NOTE =
  "Written by scripts/prices.mjs from the owner's Google Sheet. Don't edit by hand: change the Sheet, or run npm run prices.";

const SECTIONS = { airport: 'Airport', golf: 'Golf', local: 'Local' };
const LIMITS = { fare: [1, 999], meetAndGreet: [0, 200], perMile: [0.5, 20] };

/** RFC 4180 CSV: quoted fields, doubled quotes, commas and line breaks inside quotes. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (field += '"'), i++;
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') row.push(field), (field = '');
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field), rows.push(row), (row = []), (field = '');
    } else field += c;
  }
  if (field !== '' || row.length) row.push(field), rows.push(row);
  return rows;
}

const clean = (s) => (s ?? '').replace(/ /g, ' ').trim();

/** "£155", "155", "155.00", "2.50" → number, or null if it isn't a plain amount. */
export function parseAmount(raw) {
  const s = clean(raw).replace(/^£\s*/, '').replace(/,/g, '');
  return /^\d+(\.\d{1,2})?$/.test(s) ? Number(s) : null;
}

/** Names that blog posts use in £{{price:Name}}, so those rows must stay in the Sheet. */
export function namesUsedInContent(dir = contentDir) {
  const names = new Set();
  if (!fs.existsSync(dir)) return names;
  for (const entry of fs.readdirSync(dir, { recursive: true })) {
    if (!/\.mdx?$/.test(entry)) continue;
    for (const m of fs.readFileSync(path.join(dir, entry), 'utf8').matchAll(PRICE_TOKEN)) names.add(m[1].trim());
  }
  return names;
}

/**
 * Turn the Sheet's rows into prices. Returns { prices, errors }; prices is null when there are errors.
 * Rows above the header row (Type | Journey | Price) are instructions and are skipped, as are blank rows
 * and any other columns.
 */
export function readSheet(rows, { farePages = {}, contentNames = new Set() } = {}) {
  const errors = [];
  const headerAt = rows.findIndex((r) => {
    const cells = r.map((c) => clean(c).toLowerCase());
    return cells.includes('type') && cells.some((c) => c.startsWith('journey')) && cells.some((c) => c.startsWith('price'));
  });
  if (headerAt === -1) {
    return { prices: null, errors: ['Couldn\'t find the heading row with "Type", "Journey" and "Price" in it.'] };
  }
  const header = rows[headerAt].map((c) => clean(c).toLowerCase());
  const col = {
    type: header.indexOf('type'),
    name: header.findIndex((c) => c.startsWith('journey')),
    price: header.findIndex((c) => c.startsWith('price')),
  };

  const prices = { airport: [], golf: [], local: [], meetAndGreet: null, perMile: null };
  const seen = new Map();
  const failed = new Set(); // names whose row already has an error, so they aren't reported twice

  rows.slice(headerAt + 1).forEach((r, i) => {
    const line = headerAt + i + 2; // the row number as the owner sees it in Google Sheets
    const type = clean(r[col.type]);
    const name = clean(r[col.name]).replace(/\s+/g, ' ');
    const rawPrice = clean(r[col.price]);
    if (!type && !name && !rawPrice) return;

    const where = `Row ${line}${name ? ` (${name})` : ''}`;
    if (!name) return errors.push(`${where}: the Journey is empty.`);
    if (!type) return errors.push(`${where}: the Type is empty. Use Airport, Golf, Local or Extra.`);
    if (name.length > 40 || !/^[\p{L}\p{N} '&.,()\-–/]+$/u.test(name)) {
      return errors.push(`${where}: the Journey should be a short place name (letters, numbers and spaces).`);
    }
    const lower = name.toLowerCase();
    const fail = (message) => (failed.add(lower), errors.push(message));
    if (seen.has(lower)) return errors.push(`${where}: "${name}" is listed twice (also row ${seen.get(lower)}).`);
    seen.set(lower, line);

    const amount = parseAmount(rawPrice);
    if (amount === null) return fail(`${where}: "${rawPrice || '(blank)'}" isn't a price. Write just the number, like 155.`);

    const t = type.toLowerCase();
    const section = Object.keys(SECTIONS).find((s) => t.startsWith(s));
    if (section) {
      const [min, max] = LIMITS.fare;
      if (!Number.isInteger(amount)) return fail(`${where}: use whole pounds (${Math.round(amount)}, not ${rawPrice}).`);
      if (amount < min || amount > max) return fail(`${where}: £${amount} is outside £${min} to £${max}, so it's probably a typo.`);
      prices[section].push({ destination: name, price: amount });
    } else if (t.startsWith('extra')) {
      const which = /meet/.test(lower) ? 'meetAndGreet' : /mile/.test(lower) ? 'perMile' : null;
      if (!which) return errors.push(`${where}: Extra rows are "Meet-and-greet" and "Per mile"; the site has nowhere to show "${name}".`);
      if (prices[which] !== null) return errors.push(`${where}: there's already a ${which === 'perMile' ? 'per mile' : 'meet-and-greet'} row.`);
      const [min, max] = LIMITS[which];
      if (amount < min || amount > max) return errors.push(`${where}: £${amount} is outside £${min} to £${max}, so it's probably a typo.`);
      if (which === 'meetAndGreet' && !Number.isInteger(amount)) return errors.push(`${where}: use whole pounds.`);
      prices[which] = amount;
    } else {
      fail(`${where}: Type "${type}" isn't one of Airport, Golf, Local or Extra.`);
    }
  });

  for (const [section, label] of Object.entries(SECTIONS)) {
    if (!prices[section].length && !errors.length) errors.push(`There are no ${label} rows; the site needs at least one.`);
  }
  if (prices.meetAndGreet === null) errors.push('The "Meet-and-greet" row (Type: Extra) is missing.');
  if (prices.perMile === null) errors.push('The "Per mile" row (Type: Extra) is missing.');

  for (const [name, page] of Object.entries(farePages)) {
    if (name.startsWith('_')) continue;
    const found = prices[page.section]?.some((f) => f.destination === name);
    if (!found && !failed.has(name.toLowerCase())) {
      errors.push(
        `"${name}" must stay in the Sheet with Type ${SECTIONS[page.section]}, spelt exactly like that: it has its own page on the site.`,
      );
    }
  }
  const allNames = new Set([...prices.airport, ...prices.golf, ...prices.local].map((f) => f.destination.toLowerCase()));
  for (const name of contentNames) {
    const n = name.toLowerCase();
    if (n === 'meet-and-greet' || n === 'per mile') continue;
    if (!allNames.has(n) && !failed.has(n)) errors.push(`"${name}" must stay in the Sheet: a blog post quotes its price.`);
  }

  return errors.length ? { prices: null, errors } : { prices, errors };
}

/** What changed between two price lists, and which changes are big enough to look like typos. */
export function compare(before, after) {
  const flat = (p) =>
    new Map([
      ...[...p.airport, ...p.golf, ...p.local].map((f) => [f.destination, f.price]),
      ['Meet-and-greet', p.meetAndGreet],
      ['Per mile', p.perMile],
    ]);
  const a = flat(before);
  const b = flat(after);
  const lines = [];
  const big = [];
  for (const [name, price] of b) {
    if (!a.has(name)) lines.push(`Added ${name}: £${formatPounds(price)}`);
    else if (a.get(name) !== price) {
      const was = a.get(name);
      lines.push(`${name}: £${formatPounds(was)} → £${formatPounds(price)}`);
      if (was > 0 && Math.abs(price - was) / was > 0.5) big.push(`${name}: £${formatPounds(was)} → £${formatPounds(price)}`);
    }
  }
  for (const name of a.keys()) if (!b.has(name)) lines.push(`Removed ${name}`);
  const order = (p) => JSON.stringify([p.airport, p.golf, p.local].map((s) => s.map((f) => f.destination)));
  if (!lines.length && order(before) !== order(after)) lines.push('Rows reordered');
  return { lines, big };
}

function report(text) {
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
}

function setOutput(changed) {
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
}

async function main() {
  const args = process.argv.slice(2);
  const fileArg = args.includes('--file') ? args[args.indexOf('--file') + 1] : null;
  const checkOnly = args.includes('--check');

  let csv;
  if (fileArg) csv = fs.readFileSync(fileArg, 'utf8');
  else {
    const url = process.env.PRICES_CSV_URL;
    if (!url) throw new Error('PRICES_CSV_URL isn\'t set (add it to StAAT/.env.staging, or pass --file).');
    const res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw new Error(`The Sheet answered ${res.status}. Is it still published to the web?`);
    csv = await res.text();
    if (/^\s*</.test(csv)) throw new Error('The Sheet sent a web page, not CSV. Publish it to the web as "Comma-separated values".');
  }

  const farePages = JSON.parse(fs.readFileSync(farePagesPath, 'utf8'));
  const { prices, errors } = readSheet(parseCsv(csv), { farePages, contentNames: namesUsedInContent() });
  if (!prices) {
    report('### The price Sheet needs fixing\n\nNothing on the website was changed.\n');
    for (const e of errors) report(`- ${e}`);
    setOutput(false);
    process.exit(1);
  }

  const before = JSON.parse(fs.readFileSync(pricesPath, 'utf8'));
  const { lines, big } = compare(before, prices);
  if (!lines.length) {
    console.log('Prices match the Sheet. Nothing to do.');
    setOutput(false);
    return;
  }

  if (big.length && process.env.ALLOW_BIG_CHANGES !== 'true') {
    report('### A price changed by more than half\n\nThat\'s usually a typo, so nothing on the website was changed:\n');
    for (const l of big) report(`- ${l}`);
    report('\nIf it\'s right, run the "StAAT prices" action by hand with "Allow big changes" ticked.');
    setOutput(false);
    process.exit(1);
  }

  report('### Price changes from the Sheet\n');
  for (const l of lines) report(`- ${l}`);
  if (checkOnly) {
    setOutput(false);
    return;
  }
  fs.writeFileSync(pricesPath, `${JSON.stringify({ _note: NOTE, ...prices }, null, 2)}\n`);
  console.log(`Wrote ${path.relative(root, pricesPath)}`);
  setOutput(true);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    report(`### Couldn't read the price Sheet\n\n${err.message}\n\nNothing on the website was changed.`);
    setOutput(false);
    process.exit(1);
  });
}
