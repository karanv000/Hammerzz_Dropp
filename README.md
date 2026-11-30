# D-DROPP by Hammerzz

Private local review of the Vagator, Goa nightclub website. The preview uses Next.js App Router, TypeScript, Tailwind CSS, and Motion for React. Public-facing copy and event data render on the server. The reservation assistant and form use a local sandbox for event/date, party size, and reservation type.

## Run locally

Use Node.js 20.9 or newer. The commands below are for PowerShell with `npm.cmd`.

```powershell
cd 'C:\Users\karan\OneDrive\Desktop\Codes\Hammerzz\ddropp-preview'
npm.cmd ci
$env:NEXT_TELEMETRY_DISABLED = '1'
npm.cmd run dev
```

Open `http://127.0.0.1:3000` on this computer. For a production-mode review, run `npm.cmd run build` followed by `npm.cmd start` in place of the development command. The scripts bind to loopback for local review. If you want a different canonical origin, set `PREVIEW_ORIGIN` to a loopback origin when building. The canonical origin is fixed for the build and defaults to `http://127.0.0.1:3000`.

```powershell
npx.cmd playwright install chromium
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
```

Playwright starts a production server on port 3100. `PLAYWRIGHT_BASE_URL` can point to an already running local review server. Set `CAPTURE_PREVIEW_SCREENSHOTS=1` to attach desktop and mobile captures to the Playwright run.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | D-DROPP introduction, upcoming lineup, visit and reservations links, FAQs |
| `/events` | Dated events and archive, with a separate treatment for recurring nights |
| `/events/[slug]` | One dated event, source and verification date, local reservation demo link |
| `/visit` | Venue name and sourced address, directions, FAQs |
| `/reservations` | Booking assistant and accessible form, both in sandbox mode |
| `/robots.txt` and `/sitemap.xml` | Crawl disallow and empty preview sitemap |

## Update the venue and lineup

Edit `lib/content/records.ts` for the venue, FAQs, and dated events. Keep a sourced record's listing URL and `verifiedOn` date together. Use a unique slug per dated occurrence. Keep the slug stable if an occurrence is rescheduled. The same records drive visible dates, descriptions, FAQ answers, and JSON-LD on the relevant pages.

Use `YYYY-MM-DDTHH:mm:ss+05:30` for a known local time, and `YYYY-MM-DD` when the date is the available precision. For a verified overnight finish, use the next calendar date in `endDate`. Omit an uncertain finish. The lineup archives an event with no known finish at the following midnight in Asia/Kolkata. That cutoff affects grouping only. For cancellation or postponement, retain the original published start and update the status. For a reschedule, set the new start and `previousStartDate`. The preview's three December listings agree on starts and conflict on finishes.

Label future editorial fixtures with `sample: true` and keep them out of event JSON-LD and the booking catalog. This preview serves an empty sitemap and applies `noindex, nofollow` in HTML and `X-Robots-Tag` to all routes. Loopback binding provides the access boundary for this local run. Any remote review would need private access control before it could be shared. [Google guidance on noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)

## Booking sandbox

The assistant accepts an event or a synthetic night, a party size from 1 to 12, and Entry or Table. It presents a summary before the visitor chooses **Submit demo request**. The form can also submit with JavaScript disabled. The sandbox asks for no names, phone numbers, emails, or payment details. Submissions stay with the local server. A sandbox reference means the simulation succeeded.

`POST /api/booking` accepts JSON or a native URL-encoded form. The request contract in `lib/contracts.ts` consists of `event`, `partySize`, `type`, `scenario`, and `requestId`. Responses use `accepted`, `invalid`, `retry`, or `conflict`. An identical replay uses the same request ID and gets the original sandbox reference. A changed selection needs a new ID. The `retry` scenario yields one simulated temporary failure, then lets the same request succeed on retry. Native form submissions return an HTML result with a retry or return link. The local process holds up to 2,048 hashed idempotency records for 30 minutes.

The `ReservationProvider` interface in `lib/booking/provider.ts` defines server-side `checkAvailability(selection)` and idempotent `submit(selection, requestId)`. Reuse the idempotency key when retrying or checking an unknown outcome. Use confirmation copy only after an approved provider accepts the request. Provider approval, secrets, data retention, and end-to-end validation are release work.

## Reference review

- The two Makarena pages informed FAQ placement and the distinction between recurring nights and dated events. Raw page source included JSON-LD on both, including FAQ content on the homepage and an event series on the calendar. [Homepage](https://hammerzzmakarena.com/) · [Goa party calendar](https://hammerzzmakarena.com/goa-party-calendar.php)
- Hammerzz Club informed dated-lineup browsing. Its homepage source included one JSON-LD script with a site/page/article graph. [Hammerzz Club](https://hammerzzclub.com/)
- D-DROPP’s Instagram source identified the club and account. The artwork in this review was commissioned as fictional editorial concept art. No club photographs, artist likenesses, or sister-outlet assets were used. The old Linktree and the unverified “Christopher/Chris” reference were excluded. [D-DROPP Instagram](https://www.instagram.com/ddropphammerzz/)
- Source listings checked November 30, 2026. [Carnival on LiveFiesta](https://book.livefiesta.com/events/the-great-indian-bollywood-carnival-at-d-dropp-hammerzz/goa) · [MADMEN on District](https://www.district.in/events/madmen-live-at-ddropp-hammerzz-dec6-2026-buy-tickets) · [MADMEN on LiveFiesta](https://book.livefiesta.com/event/madmen-live-at-d-dropp-hammerzz) · [NYE on District](https://www.district.in/events/nye-2027-the-biggest-new-year-eve-at-ddropp-dec31-2026-buy-tickets)
- Implementation references. [Next.js JSON-LD](https://nextjs.org/docs/app/guides/json-ld) · [Next.js robots](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots) · [Next.js sitemap](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap) · [Schema.org NightClub](https://schema.org/NightClub) · [Schema.org MusicEvent](https://schema.org/MusicEvent) · [Google event structured data](https://developers.google.com/search/docs/appearance/structured-data/event) · [Motion accessibility](https://motion.dev/docs/react-accessibility)

## Concept artwork

The built-in ImageGen tool produced the following images. Both are labeled as concepts in the preview.

**`public/art/after-dark.webp`**

> Use case: ads-marketing. Landscape hero artwork for a private nightlife website review, original fictional space. A cinematic wide documentary photo from behind a packed nightclub crowd at midnight, strong dark burgundy black negative space across the left 45 percent for web typography, distant elevated DJ booth, radiant vermilion horizontal lights and fine stage haze primarily across middle-right with silhouetted audience hands and subtle flash reflections. Intimate architectural scale, layered visual depth, analogue 35mm grain, black shadows, dense red color, a few warm white spotlights, energetic but sophisticated contemporary Indian dance crowd, silhouettes and no identifiable faces. The dark left still has atmospheric faint texture. Wide landscape composition. No text, no logos, no watermark, no reference to an identifiable venue.

**`public/art/madmen.webp`**

> Use case: illustration-story. Original record sleeve artwork for an Indian electronic nightlife website, square. A brutalist black and vermilion red duotone print of two anonymous helmet-like chrome forms in orbit, oversized concentric speaker rings and stark halftone textures, analog screenprint, torn black paper edges, acid-red highlights. Modern underground dance music poster art, highly tactile, purely abstract and non-representational; real performers are not depicted. Dominant red with black forms and warm white metal catches. No words, no type, no logo, no watermark.

## Release checklist

- [ ] Approve the wordmark and concept artwork or supply cleared venue and artist photography.
- [ ] Approve the address and map pin, venue contact channel, entry rules, accessibility details, and event dates and policies. Supply menu content if a menu page is needed.
- [ ] Approve the production domain and ticketing destinations. Set canonical and schema IDs to the approved origin and define public sitemap and indexing behavior at launch.
- [ ] Approve the booking provider, guest fields, retention, availability and confirmation rules. Exercise failure and retry with its test credentials before enabling real transactions.
- [ ] Re-run mobile, desktop, no-JavaScript, reduced-motion, indexing, structured-data, and reservation checks with release data and configuration.
