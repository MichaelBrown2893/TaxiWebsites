import { test, expect, type Page } from '@playwright/test';

// The banner only exists once business.ga4Id is set. Google's script only loads on the live address, so here we
// check what the page decides (data-analytics and dataLayer), and that nothing is ever requested from Google.
const googleRequests = (page: Page) => {
  const urls: string[] = [];
  page.on('request', (request) => {
    if (/google-analytics|googletagmanager/.test(request.url())) urls.push(request.url());
  });
  return urls;
};

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  test.skip((await page.locator('#consent').count()) === 0, 'no GA4 Measurement ID set in business.ts');
});

test('first visit shows the banner and sends nothing to Google', async ({ page }) => {
  const google = googleRequests(page);
  await page.goto('/fares/');

  const banner = page.locator('#consent');
  await expect(banner).toBeVisible();
  await expect(banner.getByRole('button', { name: 'Accept' })).toBeVisible();
  await expect(banner.getByRole('button', { name: 'Reject' })).toBeVisible();
  await expect(banner.getByRole('link', { name: 'Privacy and cookies' })).toHaveAttribute('href', '/privacy/');
  expect(await page.evaluate(() => (window as any).dataLayer?.length ?? 0)).toBe(0);
  expect(google).toEqual([]);
});

test('Accept turns analytics on and is remembered', async ({ page }) => {
  const google = googleRequests(page);
  await page.locator('#consent').getByRole('button', { name: 'Accept' }).click();

  await expect(page.locator('#consent')).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute('data-analytics', 'on');

  await page.goto('/contact/');
  await expect(page.locator('#consent')).toBeHidden();
  await expect(page.locator('html')).toHaveAttribute('data-analytics', 'on');
  // Not the live address, so Google's script must not load.
  expect(google).toEqual([]);
});

test('Reject keeps analytics off and is remembered', async ({ page }) => {
  await page.locator('#consent').getByRole('button', { name: 'Reject' }).click();
  await expect(page.locator('#consent')).toBeHidden();

  await page.goto('/contact/');
  await expect(page.locator('#consent')).toBeHidden();
  await expect(page.locator('html')).not.toHaveAttribute('data-analytics', 'on');
  expect(await page.evaluate(() => (window as any).dataLayer?.length ?? 0)).toBe(0);
});

test('Cookie settings reopens the banner, and withdrawing clears Google cookies', async ({ page, context }) => {
  await page.locator('#consent').getByRole('button', { name: 'Accept' }).click();
  await context.addCookies([{ name: '_ga', value: 'GA1.1.1.1', url: page.url() }]);

  await page.locator('.site-footer').getByRole('button', { name: 'Cookie settings' }).click();
  await expect(page.locator('#consent')).toBeVisible();
  await expect(page.locator('#consent').getByRole('button', { name: 'Accept' })).toBeFocused();

  await Promise.all([page.waitForEvent('load'), page.locator('#consent').getByRole('button', { name: 'Reject' }).click()]);
  expect((await context.cookies()).filter((cookie) => cookie.name.startsWith('_ga'))).toEqual([]);
  await expect(page.locator('html')).not.toHaveAttribute('data-analytics', 'on');
});

test('calls are counted after Accept', async ({ page }) => {
  await page.locator('#consent').getByRole('button', { name: 'Accept' }).click();
  await page.locator('.site-footer a[href^="tel:"]').first().evaluate((link) =>
    link.addEventListener('click', (event) => event.preventDefault()),
  );
  await page.locator('.site-footer a[href^="tel:"]').first().click();

  const events = await page.evaluate(() =>
    ((window as any).dataLayer as IArguments[]).map((args) => Array.from(args)).filter((args) => args[0] === 'event'),
  );
  expect(events).toContainEqual(['event', 'call_click', { link_area: 'footer' }]);
});

test('the banner fits a narrow phone and sits above the book bar', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'mobile only');
  await page.setViewportSize({ width: 320, height: 640 });
  await page.reload();

  const box = await page.locator('#consent .consent-inner').boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  await expect(page.locator('#consent').getByRole('button', { name: 'Accept' })).toBeInViewport();
  // Clicking Accept must work, i.e. the book bar isn't on top of the banner.
  await page.locator('#consent').getByRole('button', { name: 'Accept' }).click();
  await expect(page.locator('#consent')).toBeHidden();
});
