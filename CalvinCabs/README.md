# Calvin Cab website

Static Astro site for [calvincab.co.uk](https://calvincab.co.uk), deployed to one.com hosting. Planning notes live in the Obsidian vault (`Dads websites`).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server at `localhost:4321` |
| `npm run build` | Builds the static site to `dist/` |
| `npm run preview` | Serves the built site |
| `npm test` | Builds, previews and runs the Playwright tests (desktop and mobile) |

## Structure

- `src/data/business.ts` holds every business fact: phone, address, fares, fleet. Change facts here, not in pages.
- `src/components/EtoFrame.astro` embeds the Easy Taxi Office booking form, customer account and widget.
- `public/.htaccess` redirects the old WordPress URLs and forces `https://calvincab.co.uk`.

## Booking

Bookings run through Easy Taxi Office. `app.calvincab.co.uk` has had an expired certificate since 9 September 2025, so the embed loads Calvin Cab's booking form from `app.standrewsairporttransfer.co.uk`, the same ETO account. If ETO fixes the Calvin Cab subdomain, change `etoOrigin` in `EtoFrame.astro`.

The booking form links to `/my-account/` and `/terms-and-conditions/` on this site, so both pages must exist.

## Before launch

- Terms and conditions text (placeholder page, `noindex`)
- Legal business name in the footer, if Calvin Cab is a limited company
- Fare details: per vehicle or per person, vehicle-size pricing, night and weekend rates
- Cookie consent and GA4
- Confirm one.com allows `.htaccess` rewrites
- Swap stock scenery for real photos of the vans around St Andrews when available

## Photo credits

Scenery in `src/assets/photos/` is free for commercial use, with no attribution required. Credits are kept here in case they're needed.

| File | Shows | Photographer | Source |
| --- | --- | --- | --- |
| `hero.jpg` | The Old Course and St Andrews skyline | Ryan Caven | [Unsplash](https://unsplash.com/photos/xi5bIEpDdI8) |
| `golf.jpg` | Green in front of the Old Course Hotel | Ryan Caven | [Unsplash](https://unsplash.com/photos/uSNu0cRB01s) |
| `students.jpg` | Old town street, St Andrews | carina. m | [Unsplash](https://unsplash.com/photos/6TfxykCvjBM) |
| `tours.jpg` | Aerial view of St Andrews Castle and coast | Ollie Craig | [Pexels](https://www.pexels.com/photo/aerial-shot-of-sea-castle-ruins-and-city-9312570/) |

`vans.jpg` and the logo are the owner's own.
