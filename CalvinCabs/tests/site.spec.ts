import { test, expect } from '@playwright/test';

const pages = [
  '/',
  '/golf-course-taxi/',
  '/student-shuttle/',
  '/tours/',
  '/parcels/',
  '/fares/',
  '/book/',
  '/my-account/',
  '/about/',
  '/contact/',
  '/terms-and-conditions/',
];

for (const path of pages) {
  test(`${path} renders`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));

    const response = await page.goto(path);

    expect(response?.status()).toBe(200);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page).toHaveTitle(/Calvin Cab/);
    expect(errors).toEqual([]);
  });
}

test('internal links resolve', async ({ page, request }) => {
  await page.goto('/');
  const hrefs = await page
    .locator('a[href^="/"]')
    .evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute('href') ?? ''))]);

  for (const href of hrefs) {
    const response = await request.get(href);
    expect(response.status(), href).toBe(200);
  }
});

test('booking page embeds the Calvin Cab ETO form', async ({ page }) => {
  await page.goto('/book/');

  const frame = page.locator('iframe.eto-frame');
  await expect(frame).toHaveAttribute(
    'src',
    /^https:\/\/app\.standrewsairporttransfer\.co\.uk\/booking\?site_key=9ee296914db73310670c420ab6829633/,
  );
  await expect
    .poll(
      async () => {
        const frame = page.frames().find((f) => f.url().includes('site_key=9ee296914db73310670c420ab6829633'));
        return frame ? frame.title().catch(() => '') : '';
      },
      { timeout: 30_000 },
    )
    .toBe('Booking - Calvin Cab');
});

test('structured data describes the business', async ({ page }) => {
  await page.goto('/');
  const raw = await page.locator('script[type="application/ld+json"]').textContent();
  const items = JSON.parse(raw ?? '[]') as { '@type': string; telephone?: string }[];
  const business = items.find((item) => item['@type'] === 'LocalBusiness');

  expect(business?.telephone).toBe('+441334767676');
});

test('mobile shows the book and call bar', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  await page.goto('/');

  const bar = page.locator('.mobile-bar');
  await expect(bar).toBeVisible();
  await expect(bar.getByRole('link', { name: 'Book online' })).toHaveAttribute('href', '/book/');
  await expect(bar.getByRole('link', { name: 'Call' })).toHaveAttribute('href', 'tel:+441334767676');
});

test('sitemap and robots are published', async ({ request }) => {
  expect((await request.get('/sitemap-index.xml')).status()).toBe(200);
  expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap:');
});
