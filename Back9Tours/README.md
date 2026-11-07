# Back9Tours website

Static Astro site for Back9Tours, the golf transport brand shown on the family business's trailers. It's built for `www.back9tours.co.uk`, which isn't registered yet. It's a separate project from the Calvin Cab and St Andrews Airport Transfer sites, with the same design system in golf green and gold. Planning notes live in the Obsidian vault (`Dads websites`).

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server at `localhost:4321` |
| `npm run build` | Builds the static site to `dist/` |
| `npm run preview` | Serves the built site |
| `npm test` | Builds, serves on port 4420 and runs the Playwright tests (desktop and mobile) |

## Structure

- `src/data/business.ts` holds every business fact: phones, email, address, fares, courses, fleet. Change facts here, not in pages.
- `src/components/Logo.astro` is a stand-in text logo (BACK9TOURS with a ball-on-tee mark) until real artwork arrives. `public/favicon.svg` matches it.
- `src/components/EtoFrame.astro` embeds the booking form. Back9Tours has no Easy Taxi Office account of its own, so it uses St Andrews Airport Transfer's form, which carries the StAAT name.
- `public/.htaccess` forces `https://www.back9tours.co.uk`.

## Scope

Back9Tours sells golf transport only: course transfers, days out and driving for whole golf trips. The site deliberately makes no claims about booking tee times or accommodation.

## Before launch

- Register `back9tours.co.uk` and point it at one.com
- Confirm the phone numbers and email (currently the StAAT ones)
- Confirm that Back9Tours is part of the same business as St Andrews Airport Transfer and Calvin Cab (the About page says so)
- Real Back9Tours logo artwork
- Terms and conditions text (placeholder page, `noindex`)
- Legal business name in the footer, if the business is a limited company
- Fare details: per vehicle or per person, vehicle-size pricing, night and weekend rates
- Cookie consent and GA4
- Optionally, a Back9Tours site in Easy Taxi Office so the booking form carries the right name

## Photo credits

Scenery in `src/assets/photos/` is free for commercial use, with no attribution required. Credits are kept here in case they're needed.

| File | Shows | Photographer | Source |
| --- | --- | --- | --- |
| `hero.jpg` | A St Andrews fairway with the town behind | Ryan Caven | [Unsplash](https://unsplash.com/photos/EXt-qHmvA9s) |
| `courses.jpg` | The Old Course 18th-hole marker | Ryan Caven | [Unsplash](https://unsplash.com/photos/htmPMklo9JM) |
| `trips.jpg` | A coastal links green in Scotland (course not named) | Toby Harvey | [Unsplash](https://unsplash.com/photos/AbOJ00eMm0Y) |

`vans.jpg` is the owner's own photo.
