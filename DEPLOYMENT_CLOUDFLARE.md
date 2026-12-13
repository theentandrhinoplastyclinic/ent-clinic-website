# Deploying to Cloudflare (Workers & Pages)

This project uses standard **npm** (`package-lock.json`) and **Node 22** (`.node-version`) so Cloudflare builds cleanly without Bun version conflicts.

## 1. Option A — Cloudflare Workers / Git Import (Default in Cloudflare Dashboard)
- **Build command**: `npm run build`
- **Deploy command**: `npx wrangler deploy` (uses `wrangler.jsonc` -> `./dist`)

## 2. Option B — Cloudflare Pages (Classic Pages or Direct Upload)
- **Framework preset**: `Vite` (or `None`)
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- For **Direct Upload**, run `npm ci && npm run build` locally and upload the generated `dist` folder.

## 3. Google Maps Environment Variable (Optional)
In **Cloudflare Dashboard -> Settings -> Variables and Secrets / Environment variables**:
- Add `VITE_GOOGLE_MAPS_API_KEY` with your Google Maps API key (Maps JavaScript API + Places API enabled).
- In Google Cloud Console, restrict that API key by HTTP referrer to `https://yourdomain.com/*`, `https://*.pages.dev/*`, and `https://*.workers.dev/*`.

## 4. Master Backup File (`clinic-master-backup.json`)
- A baseline master backup is saved at `/clinic-master-backup.json`.
- Inside **Admin Dashboard**, click **Export Backup** to download a complete `.json` backup of all your custom edits (portrait photo, gallery photos, videos, services, and WhatsApp/SMS contact settings), and **Restore Backup** to reload it anytime.
