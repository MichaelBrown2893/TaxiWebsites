# Link-preview card and icons

- `card.html` is the 1200x630 card shown when a link to the site is shared (WhatsApp, Facebook, iMessage).
  Open it next to copies of `src/assets/photos/hero.jpg` and an icon saved as `mark.png`, screenshot at 1200x630,
  and save as `src/assets/og-card.jpg`. It has no prices, so it never goes out of date when the Sheet changes.
- `icons.py src/assets/logo-full.png <outdir>` (Python + Pillow) makes the favicon.ico, apple-touch-icon and
  192/512 icons in `public/` from the logo. After changing them, bump `?v=` in `src/layouts/Layout.astro`
  and `public/site.webmanifest`.
