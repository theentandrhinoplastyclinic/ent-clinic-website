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

## Google Maps Environment Variable (Optional)
In **Pages project -> Settings -> Environment variables**:
- Add `VITE_GOOGLE_MAPS_API_KEY` with your Google Maps API key (Maps JavaScript API + Places API enabled).
- In Google Cloud Console, restrict the key by HTTP referrer to `https://drbikashgurung.pages.dev/*` and your custom domain.

## Master Backup File (`clinic-master-backup.json`)
- Baseline master backup: `/clinic-master-backup.json`.
- Use **Export Backup** and **Restore Backup** in the website's **Admin Dashboard** anytime to save or reload your uploaded portrait photo, gallery cases, videos, and contact settings.
