# Deploying to Cloudflare Pages (`drbikashgurung.pages.dev`)

This project is pre-configured for **Cloudflare Pages** (`wrangler.jsonc` with `pages_build_output_dir: "./dist"`, `200.html` SPA fallback, `_headers`, `.node-version`, and `package-lock.json`).

## Option 1 — Direct Upload (Fastest to `pages.dev`)
1. Run `npm ci && npm run build` (or download the pre-built `dist` folder).
2. In **Cloudflare Dashboard -> Workers & Pages -> Create -> Pages -> Direct Upload**:
   - Project name: `drbikashgurung` (gives `drbikashgurung.pages.dev`)
   - Upload the `dist` folder.

## Option 2 — Connect GitHub to Cloudflare Pages
1. In **Cloudflare Dashboard -> Workers & Pages -> Create -> Pages -> Connect to Git** (make sure you choose **Pages**, not Workers):
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`

## Option 3 — Wrangler CLI
- Run `npm run build && npx wrangler pages deploy dist --project-name=drbikashgurung`

## Google Maps
- The Contact section includes a built-in embedded Google Map for Padmashree Hospital / Dr Bikash Gurung ENT & Rhinoplasty Clinic that works out of the box on `drbikashgurung.pages.dev` without requiring an API key.
- Optional: in **Pages project -> Settings -> Environment variables**, you may add `VITE_GOOGLE_MAPS_API_KEY` (Maps JavaScript API + Places API enabled, restricted by HTTP referrer to `https://drbikashgurung.pages.dev/*`).

## Private Owner Admin (`#admin`) & Master Backup
- Admin Dashboard and photo replacement controls are hidden from public visitors.
- Open `https://drbikashgurung.pages.dev/#admin` and enter your owner passcode (default: `Bikash@2026`, changeable in the Profile tab). Click **Lock & Exit** when finished.
- Baseline master backup: `/clinic-master-backup.json`. Use **Export Backup** and **Restore Backup** in the Admin Dashboard to save or reload your configuration.
