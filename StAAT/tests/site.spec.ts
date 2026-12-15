import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const pages = [
  '/',
  '/edinburgh-airport-to-st-andrews/',
  '/glasgow-airport-to-st-andrews/',
  '/golf-transfers/',
  '/golf-transfers/carnoustie/',
  '/golf-transfers/gleneagles/',
  '/student-transfers/',
  '/contracts/',
  '/fares/',
  '/fleet/',
  '/book/',
  '/my-account/',
  '/about/',
  '/contact/',
  '/terms-and-conditions/',
  '/privacy/',
  '/blog/',
];

// These tests visit as someone who has already answered the cookie banner; consent.spec.ts tests the banner itself.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('staat-analytics-consent', JSON.stringify({ choice: 'denied', at: Date.now() })),
  );
});

for (const path of pages) {
  test(`${path} renders`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    const response = await page.goto(path);

    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page).toHaveTitle(/St Andrews Airport Transfer/);
    expect(errors).toEqual([]);
  });
}

test('internal links resolve', async ({ page, request }) => {
  const hrefs = new Set<string>();
  for (const path of ['/', '/blog/']) {
    await page.goto(path);
    const found = await page
      .locator('a[href^="/"]')
      .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
    found.forEach((href) => hrefs.add(href));
  }

  for (const href of hrefs) {
    const response = await request.get(href);
    expect(response.status(), href).toBe(200);
  }
});

test('blog posts render', async ({ page }) => {
  await page.goto('/blog/');
  const posts = await page.locator('a.post-card').evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));

  for (const href of posts) {
    const response = await page.goto(href);
    expect(response?.status(), href).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
  }
});

test('booking page embeds the StAAT ETO form', async ({ page }) => {
  await page.goto('/book/');

  await expect(page.locator('iframe.eto-frame')).toHaveAttribute(
    'src',
    /^https:\/\/app\.standrewsairporttransfer\.co\.uk\/booking\?site_key=3f48ba862355b23edbba38f8836b96b4/,
  );
  await expect
    .poll(
      async () => {
        const frame = page.frames().find((f) => f.url().includes('site_key=3f48ba862355b23edbba38f8836b96b4'));
        return frame ? frame.title().catch(() => '') : '';
      },
      { timeout: 30_000 },
    )
    .toBe('Booking - St Andrews Airport Transfer');
});

test('structured data describes the business', async ({ page }) => {
  await page.goto('/');
  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  const items = JSON.parse(raw ?? '[]') as { '@type': string; telephone?: string }[];
  const business = items.find((item) => item['@type'] === 'LocalBusiness');

  expect(business?.telephone).toBe('+447817461979');
});

test('mobile shows the book and call bar', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  await page.goto('/');

  const bar = page.locator('.mobile-bar');
  await expect(bar).toBeVisible();
  await expect(bar.getByRole('link', { name: 'Book online' })).toHaveAttribute('href', '/book/');
  await expect(bar.getByRole('link', { name: 'Call' })).toHaveAttribute('href', 'tel:+447817461979');
});

test('sitemap and robots are published', async ({ request }) => {
  expect((await request.get('/sitemap-index.xml')).status()).toBe(200);
  expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap:');
});

test('no page scrolls sideways on a narrow phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  const width = 320;
  await page.setViewportSize({ width, height: 640 });

  for (const path of [...pages, '/blog/edinburgh-airport-to-st-andrews/', '/blog/golf-trips-from-st-andrews/']) {
    await page.goto(path);
    // Tables sit in rounded cards that clip their content, so a too-wide table is cut off rather than scrolling.
    const clipped = await page.evaluate(() =>
      [...document.querySelectorAll('.table-card')].filter((card) => card.scrollWidth > card.clientWidth + 1).length,
    );
    expect(clipped, `${path} has a fares table cut off at ${width}px`).toBe(0);
    // Compare with the fixed viewport width: on mobile the layout viewport grows to fit overflowing content.
    const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(pageWidth, path).toBeLessThanOrEqual(width);
  }
});

test('Book online on a journey page lands on the booking form, clear of the header', async ({ page }) => {
  await page.goto('/edinburgh-airport-to-st-andrews/');
  await page.locator('.page-hero').getByRole('link', { name: 'Book online' }).click();
  await expect(page).toHaveURL(/#book$/);

  const heading = page.getByRole('heading', { name: 'Book your transfer' });
  const headerBottom = await page.locator('.site-header').evaluate((el) => el.getBoundingClientRect().bottom);
  // The page scrolls smoothly, so wait for the heading to settle just below the sticky header.
  await expect
    .poll(() =>
      heading.evaluate((el, bottom) => {
        const top = el.getBoundingClientRect().top;
        return top >= bottom && top < window.innerHeight / 2;
      }, headerBottom),
    )
    .toBe(true);
});

test('mobile menu opens and closes', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  await page.goto('/');

  const nav = page.getByRole('navigation', { name: 'Main' });
  const toggle = page.getByRole('button', { name: 'Menu' });
  await expect(nav).toBeHidden();

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(nav.getByRole('link', { name: 'Fares' })).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(nav).toBeHidden();
});

test('side-by-side columns line up', async ({ page, isMobile }) => {
  test.skip(isMobile, 'two-column layouts only appear on wider screens; checked here at several sizes');
  test.setTimeout(120_000);
  // Laptop, small laptop or landscape tablet, and a phone turned sideways.
  const sizes = [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 932, height: 430 },
  ];
  const problems: string[] = [];

  for (const size of sizes) {
    await page.setViewportSize(size);
    for (const path of pages) {
      await page.goto(path);
      const found = await page.evaluate(() => {
        const out: string[] = [];
        const visible = (el: Element) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        };
        const isCard = (el: Element) => /\b(card|callout)\b/.test(el.className);
        const headingTop = (el: Element) => {
          const h = [...el.querySelectorAll('h1, h2, h3, h4')].find(visible);
          return h ? h.getBoundingClientRect().top : null;
        };
        const contentBox = (el: Element) => {
          if (isCard(el)) return el.getBoundingClientRect();
          const kids = [...el.querySelectorAll('*')].filter(visible).map((k) => k.getBoundingClientRect());
          const top = Math.min(...kids.map((k) => k.top));
          const bottom = Math.max(...kids.map((k) => k.bottom));
          return { top, bottom };
        };
        for (const grid of document.querySelectorAll('main .grid')) {
          const kids = [...grid.children].filter(visible);
          // Only rows where columns actually sit side by side.
          const row = kids.filter((k) => Math.abs(k.getBoundingClientRect().top - kids[0].getBoundingClientRect().top) < 30);
          if (row.length < 2) continue;
          const name = (grid.closest('section')?.querySelector('h2')?.textContent ?? grid.className).trim();
          const cards = row.map(isCard);
          const spread = (xs: number[]) => Math.max(...xs) - Math.min(...xs);
          const heads = row.map(headingTop);
          if (cards.every(Boolean)) {
            const heights = row.map((k) => k.getBoundingClientRect().height);
            if (spread(heights) > 2) out.push(`${name}: cards are different heights (${heights.map(Math.round).join(' vs ')})`);
          }
          if (cards.every((c) => c === cards[0]) && heads.every((h) => h !== null) && spread(heads as number[]) > 4) {
            out.push(`${name}: headings are on different lines (${spread(heads as number[]).toFixed(0)}px apart)`);
          }
          if (!cards.every((c) => c === cards[0])) {
            const boxes = row.map(contentBox);
            const tops = boxes.map((b) => b.top);
            const centres = boxes.map((b) => (b.top + b.bottom) / 2);
            if (spread(tops) > 8 && spread(centres) > 8) out.push(`${name}: text and card share neither a top edge nor a centre line`);
          }
        }
        return out;
      });
      problems.push(...found.map((f) => `${size.width}x${size.height} ${path} ${f}`));
    }
  }
  expect(problems).toEqual([]);
});

test('golf course pages are in the menu and link back to Golf transfers', async ({ page, isMobile }) => {
  await page.goto('/golf-transfers/carnoustie/');
  await page.locator('.page-hero').getByRole('link', { name: 'Golf transfers' }).click();
  await expect(page).toHaveURL(/\/golf-transfers\/$/);

  if (isMobile) await page.getByRole('button', { name: 'Menu' }).click();
  else await page.locator('.has-sub > a').hover();
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Gleneagles' }).click();
  await expect(page).toHaveURL(/\/golf-transfers\/gleneagles\/$/);
});

test('the menu never runs into the logo', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop only');
  // 1153px is just above the 72rem point where the menu wraps under the logo.
  for (const width of [1153, 1280, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    // Measure with the site's own font, not the wider fallback shown while it loads (Linux CI is slower to load it).
    await page.evaluate(() => document.fonts.ready);
    const gap = await page.evaluate(
      () =>
        document.querySelector('.nav-list a')!.getBoundingClientRect().left -
        document.querySelector('.brand')!.getBoundingClientRect().right,
    );
    // Linux rounds each letter to whole pixels, so the menu runs ~30px wider there than on a Mac (12.6px gap at
    // 1153px against 43px). 8px still catches the menu running into the logo.
    expect(gap, `menu overlaps the logo at ${width}px`).toBeGreaterThan(8);
  }
});

test('prices on every page come from prices.json, blog posts included', async ({ page }) => {
  const prices = JSON.parse(readFileSync(new URL('../src/data/prices.json', import.meta.url), 'utf8'));
  const price = (list: { destination: string; price: number }[], name: string) =>
    list.find((fare) => fare.destination === name)!.price;

  await page.goto('/fares/');
  for (const fare of [...prices.airport, ...prices.golf, ...prices.local]) {
    const row = page.locator('tr').filter({ has: page.locator('th, td').getByText(fare.destination, { exact: true }) });
    await expect(row.first()).toContainText(`£${fare.price}`);
  }

  await page.goto('/blog/edinburgh-airport-to-st-andrews/');
  const edinburgh = page.locator('article, main').first();
  await expect(edinburgh).toContainText(`from £${price(prices.airport, 'Edinburgh Airport')} each way`);
  await expect(edinburgh).toContainText(`for £${prices.meetAndGreet} extra`);
  await expect(edinburgh).toContainText(`is from £${price(prices.local, 'Leuchars')}.`);

  await page.goto('/blog/golf-trips-from-st-andrews/');
  const golf = page.locator('article, main').first();
  await expect(golf).toContainText(`each way: from £${price(prices.golf, 'Gleneagles')}`);
  await expect(golf).toContainText(`around £${prices.perMile} a mile`);
  for (const path of ['/blog/edinburgh-airport-to-st-andrews/', '/blog/golf-trips-from-st-andrews/']) {
    await page.goto(path);
    await expect(page.locator('body')).not.toContainText('{{price');
  }
});

test('link preview card and icons are served', async ({ page, request }) => {
  await page.goto('/');
  const og = await page.locator('meta[property="og:image"]').getAttribute('content');
  expect(og).toMatch(/og-card/);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image');
  const local = new URL(og!).pathname;
  const card = await request.get(local);
  expect(card.status()).toBe(200);
  expect(card.headers()['content-type']).toContain('image/jpeg');

  const icons = await page
    .locator('link[rel="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
  expect(icons.length).toBe(4);
  for (const href of [...icons, '/favicon.ico']) {
    expect((await request.get(href)).status(), href).toBe(200);
  }
});
