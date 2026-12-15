// node --test scripts/prices.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseCsv, parseAmount, readSheet, compare, namesUsedInContent } from './prices.mjs';

const template = fs.readFileSync(new URL('./prices-sheet-template.csv', import.meta.url), 'utf8');
const farePages = JSON.parse(fs.readFileSync(new URL('../src/data/fare-pages.json', import.meta.url), 'utf8'));
const opts = { farePages, contentNames: namesUsedInContent() };
const read = (csv) => readSheet(parseCsv(csv), opts);
const withRow = (from, to) => template.replace(from, to);
// The template is the starting point; the saved prices.json follows the owner's Sheet, so tests don't use it.
const base = read(template).prices;

test('the template reads cleanly into every section', () => {
  const { prices, errors } = read(template);
  assert.deepEqual(errors, []);
  assert.equal(prices.airport.find((f) => f.destination === 'Edinburgh Airport').price, 155);
  assert.deepEqual(prices.golf.map((f) => f.destination), ['Carnoustie', 'Gleneagles']);
  assert.equal(prices.local.length, 3);
  assert.equal(prices.meetAndGreet, 20);
  assert.equal(prices.perMile, 3);
  assert.deepEqual(compare(base, prices).lines, []);
});

test('CSV quoting, pound signs and pence', () => {
  assert.deepEqual(parseCsv('a,"b, c","say ""hi"""\r\n1,2,3'), [['a', 'b, c', 'say "hi"'], ['1', '2', '3']]);
  assert.equal(parseAmount('£155'), 155);
  assert.equal(parseAmount(' 1,200 '), 1200);
  assert.equal(parseAmount('2.50'), 2.5);
  assert.equal(parseAmount('155ish'), null);
  assert.equal(parseAmount(''), null);
});

test('a changed price is reported', () => {
  const { prices } = read(withRow('Edinburgh Airport,155', 'Edinburgh Airport,£160'));
  assert.deepEqual(compare(base, prices), { lines: ['Edinburgh Airport: £155 → £160'], big: [] });
});

test('a likely typo (more than half up or down) is flagged as big', () => {
  const { prices } = read(withRow('Edinburgh Airport,155', 'Edinburgh Airport,15'));
  assert.deepEqual(compare(base, prices).big, ['Edinburgh Airport: £155 → £15']);
});

test('new rows are added; rows without pages can go', () => {
  const { prices, errors } = read(withRow('Airport,Dundee Airport,50,', 'Airport,Prestwick Airport,240,'));
  assert.deepEqual(errors, []);
  assert.deepEqual(compare(base, prices).lines, ['Added Prestwick Airport: £240', 'Removed Dundee Airport']);
});

test('problems are explained and stop the update', () => {
  const cases = [
    [withRow('Glasgow Airport,200', 'Glasgow Airport,'), /Glasgow Airport.*isn't a price/],
    [withRow('Glasgow Airport,200', 'Glasgow Airport,two hundred'), /isn't a price/],
    [withRow('Glasgow Airport,200', 'Glasgow Airport,1555'), /outside £1 to £999/],
    [withRow('Glasgow Airport,200', 'Glasgow Airport,199.50'), /whole pounds/],
    [withRow('Golf,Gleneagles', 'Golf,Glen Eagles'), /"Gleneagles" must stay in the Sheet/],
    [withRow('Local,Kingsbarns,30', 'Local,Kingsbarn,30'), /"Kingsbarns" must stay.*blog post/],
    [withRow('Airport,Dundee Airport', 'Airport,Edinburgh Airport'), /listed twice/],
    [withRow('Golf,Carnoustie', 'Gold,Carnoustie'), /Type "Gold"/],
    [withRow('Extra,Per mile,3', ',,,'), /"Per mile" row/],
    [template.replace('Type,Journey', 'Kind,Journey'), /heading row/],
  ];
  for (const [csv, expected] of cases) {
    const { prices, errors } = read(csv);
    assert.equal(prices, null, `should fail: ${expected}`);
    assert.match(errors.join('\n'), expected);
  }
});
