# Saudi Via Cloudflare Pages

Production site https://saudivia.pages.dev

The release manifest pins the public files of deployment f05851f9 by SHA-256. Restore with Node 22 or newer using `node restore.mjs`. Preserve the original deployment. A fresh checkout needs that deployment to download the base files.

Place replacements in `overrides/` at the same relative paths. Run the restore command in a clean checkout, review the generated pages folder, and publish from an authorized workstation with `npx wrangler@4.176.2 pages deploy pages --project-name saudivia --branch main --no-bundle` after confirming the Pages production branch. This branch uses manual deployment. The API still depends on Vercel. Do not commit credentials or private server files.
