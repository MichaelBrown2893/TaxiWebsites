import { test, expect } from '@playwright/test';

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
  '/blog/',
];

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
