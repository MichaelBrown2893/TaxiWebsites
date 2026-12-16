# St Andrews Airport Transfer website

Static Astro site for [standrewsairporttransfer.co.uk](https://www.standrewsairporttransfer.co.uk), deployed to one.com hosting. It's a separate project from the Calvin Cab site, with the same design system in StAAT's colours. Planning notes live in the Obsidian vault (`Dads websites`).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server at `localhost:4321` |
| `npm run build` | Builds the static site to `dist/` |
| `npm run preview` | Serves the built site |
| `npm test` | Builds, serves on port 4410 and runs the Playwright tests (desktop and mobile) |

## Structure

- `src/data/business.ts` holds every business fact: phones, email, address, fares, fleet. Change facts here, not in pages.
- `src/components/JourneyPage.astro` is the template for the fixed-fare journey pages (Edinburgh, Glasgow, Carnoustie, Gleneagles).
- `src/components/EtoFrame.astro` embeds the Easy Taxi Office booking form, widget and customer account.
- `src/content/blog/` holds blog posts as Markdown. Posts must only state confirmed facts. Prices in posts are plain text, so update them if the fares in `business.ts` change.
- `public/.htaccess` redirects the old WordPress URLs and forces `https://www.standrewsairporttransfer.co.uk`.

## Booking

Bookings run through Easy Taxi Office at `app.standrewsairporttransfer.co.uk` with StAAT's `site_key`. The Calvin Cab site also uses this subdomain, because `app.calvincab.co.uk` has an expired certificate.

## Before launch

- Terms and conditions text (placeholder page, `noindex`)
- Legal business name in the footer, if the business is a limited company
- Fare details: per vehicle or per person, vehicle-size pricing, night and weekend rates
- Cookie consent and GA4
- Confirm one.com allows `.htaccess` rewrites
- Swap stock scenery for real photos of the vans when available

## Photo credits

The photos in `src/assets/photos/` are free for commercial use. The Unsplash ones need no attribution; credits are kept here in case they're needed. The two course photos (Carnoustie and Gleneagles) are from Geograph under CC BY-SA 2.0, which **does** require a visible credit: their pages show one in the banner (the `imageCredit` prop on `JourneyPage`). Keep it if you move or reuse those photos.

| File | Shows | Photographer | Source |
| --- | --- | --- | --- |
| `hero.jpg` | Hamilton Grand and the St Andrews skyline from the dunes | Ryan Caven | [Unsplash](https://unsplash.com/photos/uFqaP53iuDI) |
| `airport.jpg` | A plane coming in to land against a blue sky | John McArthur | [Unsplash](https://unsplash.com/photos/8KLLgqHMAv4) |
| `airport-dusk.jpg` | A plane landing on a runway at dusk (mirrored, so the plane sits clear of the heading). Glasgow page banner | carmen dominguez | [Unsplash](https://unsplash.com/photos/7qEMRr_LDaA) |
| `golf.jpg` | A green on the St Andrews links | Ryan Caven | [Unsplash](https://unsplash.com/photos/YflWkIZqRfM) |
| `students.jpg` | Packing a suitcase | Neakasa | [Unsplash](https://unsplash.com/photos/Ufkl-tWch_A) |
| `contracts.jpg` | The R&A clubhouse clock | Ryan Caven | [Unsplash](https://unsplash.com/photos/DM5cgYc9nIY) |
| `carnoustie.jpg` | The 18th green of the Championship Course, Carnoustie, with the Barry Burn. Carnoustie page banner | Jim Smillie | [Geograph](https://www.geograph.org.uk/photo/4747170), CC BY-SA 2.0 (credit shown on the page) |
| `gleneagles.jpg` | Gleneagles golf course towards Whether Hill and the Ochils (cropped). Gleneagles page banner | Les Hull | [Geograph](https://www.geograph.org.uk/photo/6662209), CC BY-SA 2.0 (credit shown on the page) |

`vans.jpg` and the logo are the owner's own.
