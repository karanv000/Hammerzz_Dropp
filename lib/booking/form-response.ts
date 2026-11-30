import type { BookingResult, BookingSelection } from '@/lib/contracts';

const titles = {
  accepted: 'Sandbox request accepted',
  retry: 'Your request can be retried',
  invalid: 'Check your request',
  conflict: 'Start a new demo request',
} as const;

function html(value: string | number) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

export function formResponse(result: BookingResult, status: number, selection?: BookingSelection) {
  const title = titles[result.status];
  const retry = result.status === 'retry' && selection
    ? `<form method="post" action="/api/booking">${Object.entries(selection).map(([key, value]) =>
        `<input type="hidden" name="${html(key)}" value="${html(value)}">`).join('')}
        <button type="submit">Retry demo request</button></form>`
    : '';
  const detail = result.status === 'accepted'
    ? `<p>This private preview has recorded your selection for this demo.</p>
       <dl><dt>Demo reference</dt><dd>${html(result.reference)}</dd></dl>`
    : `<p>${html(result.message)}</p>`;
  return new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow,noarchive"><title>${title} | D-DROPP by Hammerzz</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:#100e0f;color:#f5ece1;font:1rem/1.6 system-ui,sans-serif}
main{max-width:42rem;margin:clamp(3rem,12vh,9rem) auto;padding:clamp(1.3rem,6vw,3.5rem);border-top:3px solid #ff533b;background:#21191a}
small,dt{font:600 .76rem/1.5 ui-monospace,monospace;letter-spacing:.08em;text-transform:uppercase;color:#c6b7b1}
h1{margin:.7em 0 .3em;font-size:clamp(2rem,7vw,3.9rem);line-height:1.04;letter-spacing:-.05em}
p{color:#d7c8c3}dl{margin:1.6rem 0;padding:1rem 0;border-block:1px solid #57494a}dd{margin:.25rem 0 0;font:600 1.2rem ui-monospace,monospace}
a{display:inline-block;color:#f5ece1;padding:.65rem 0;text-underline-offset:.3em}button{min-height:46px;margin:.6rem 0;padding:.7rem 1.1rem;background:#ff533b;color:#100e0f;border:0;font:700 1rem system-ui,sans-serif;cursor:pointer}
:focus-visible{outline:3px solid #ffb5a8;outline-offset:4px}
</style></head><body><main><small>D-DROPP by Hammerzz / Booking sandbox</small><h1>${title}</h1>
${detail}${retry}<a href="/reservations">Back to reservations</a></main></body></html>`, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
    },
  });
}
