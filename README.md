# Grace Villa Mykonos — website

Static site (GitHub Pages, custom domain in `CNAME`). Upload/replace all files in the repository root.

## Files
- `index.html` — the homepage
- `privacy.html` — privacy & cookies policy
- `style.css`, `main.js`
- `grace.mp4` — experience video (unchanged)
- `assets/` — logos, favicons, self-hosted fonts (Bodoni Moda + Inter, SIL Open Font License)
- The old `logo.png` is no longer used and can be deleted.

## Quick settings (top of `main.js`)
- `INSTAGRAM_URL` / `INSTAGRAM_LABEL` — currently Roomers Collection's Instagram. Replace with Grace Villa's own account if you have one.
- `BOOKING_URL` — leave empty to use the on-site booking form (opens the guest's email app addressed to book@gracevillamykonos.com, cc gracevilla@roomerscollection.com). Paste a booking-engine link to send guests there with their dates instead.
- `CC_EMAIL` — set to `""` to stop the cc.

## Roomers Collection link-in
Roomers Collection's "Continue to booking" sends guests to
`https://gracevillamykonos.com/?checkin=YYYY-MM-DD&checkout=YYYY-MM-DD`.
The site reads those dates (and optional `guests=`) and opens the booking form pre-filled.

## Offers
The three offer cards are in `index.html` under `<!-- OFFERS -->`. Edit the text to match what you actually offer.
