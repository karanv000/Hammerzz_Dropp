# PHP review preview

This package serves snapshots of the existing Next.js pages on PHP hosting. It keeps the original scripts, styles, media, initial HTML and structured data. It does not start a Node.js process on the host. Content and time-sensitive event labels reflect the export date. Rebuild and export again after a design, content or lineup change.

## Build and export locally

From the project root, run `npm ci`, `npm run build` and `npm start`. With the production build running at `http://127.0.0.1:3000`, run `node deployment/php-preview/export.mjs review/php-preview-new`. Use a new output directory for each export.

The temporary site uses the HTTPS origin configured in `index.php`. Anyone with the link can open the preview. Responses retain the preview indexing directives.

## Host layout

- Put `index.php` and `.htaccess` in the PHP site's `public_html` directory. Apache-compatible rewrite rules must be enabled.
- Put `ddropp-private-content` alongside `public_html`, never inside it. The PHP process should have access to this directory, and it must be writable for short-lived sandbox request state. Never include sandbox state in a release archive.
- Serve over HTTPS. Run `node deployment/php-preview/smoke.mjs <https-origin>` to check anonymous pages, assets and the sandbox flow.

The PHP booking endpoint accepts only event, demo party size, reservation type, test scenario and request ID. It returns test references and stores no contact details. It has no payment or availability connection. Use the Next.js booking adapter contract in the root README for any future live integration.
