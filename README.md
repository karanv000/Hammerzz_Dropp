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

Playwright starts a production server on port 3100. `PLAYWRIGHT_BASE_URL` can point to an already running local review server. Set `CAPTURE_PREVIEW_SCREENSHOTS=1` to write desktop and mobile captures to `test-results/`.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | D-DROPP introduction, dated lineup, club photography, entry and table paths, Google reviews, FAQs, and directions |
| `/events` | Dated events and archive, with a separate treatment for recurring nights |
| `/events/[slug]` | One dated event, source and verification date, local reservation demo link |
| `/visit` | Club photography, Google Maps and directions, published entry requirements, and FAQs |
| `/reservations` | Booking assistant and accessible form, both in sandbox mode |
| `/robots.txt` and `/sitemap.xml` | Crawl disallow and empty preview sitemap |

## Update the venue and lineup

Edit `lib/content/records.ts` for the venue, FAQs, and dated events. Keep a sourced record's listing URL and `verifiedOn` date together. Use a unique slug per dated occurrence. Keep the slug stable if an occurrence is rescheduled. The same records drive visible dates, descriptions, FAQ answers, and JSON-LD on the relevant pages.

Use `YYYY-MM-DDTHH:mm:ss+05:30` for a known local time, and `YYYY-MM-DD` when the date is the available precision. For a verified overnight finish, use the next calendar date in `endDate`. Omit an uncertain finish. The lineup archives an event with no known finish at the following midnight in Asia/Kolkata. That cutoff affects grouping only. For cancellation or postponement, retain the original published start and update the status. For a reschedule, set the new start and `previousStartDate`. The preview's three December listings agree on starts and conflict on finishes.

Label future editorial fixtures with `sample: true` and keep them out of event JSON-LD and the booking catalog. This preview serves an empty sitemap and applies `noindex, nofollow` in HTML and `X-Robots-Tag` to all routes. Loopback binding provides the access boundary for this local run. Any remote review would need private access control before it could be shared. [Google guidance on noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)

## Booking sandbox

The assistant accepts an event or a synthetic night, a party size from 1 to 12, and Entry or Table. The homepage paths preselect the reservation type with `?type=entry` or `?type=table`. The assistant presents a summary before the visitor chooses **Submit demo request**. The form can also submit with JavaScript disabled. The sandbox asks for no names, phone numbers, emails, or payment details. Submissions stay with the local server. A sandbox reference means the simulation succeeded.

`POST /api/booking` accepts JSON or a native URL-encoded form. The request contract in `lib/contracts.ts` consists of `event`, `partySize`, `type`, `scenario`, and `requestId`. Responses use `accepted`, `invalid`, `retry`, or `conflict`. An identical replay uses the same request ID and gets the original sandbox reference. A changed selection needs a new ID. The `retry` scenario yields one simulated temporary failure, then lets the same request succeed on retry. Native form submissions return an HTML result with a retry or return link. The local process holds up to 2,048 hashed idempotency records for 30 minutes.

The `ReservationProvider` interface in `lib/booking/provider.ts` defines server-side `checkAvailability(selection)` and idempotent `submit(selection, requestId)`. Reuse the idempotency key when retrying or checking an unknown outcome. Use confirmation copy only after an approved provider accepts the request. Provider approval, secrets, data retention, and end-to-end validation are release work.

## Reference review

- The Makarena homepage informed the progression from venue introduction to lineup, club photography, booking, FAQs, and directions. The calendar informed the distinction between recurring nights and dated events. Raw page source included JSON-LD on both, including FAQ content on the homepage and an event series on the calendar. [Homepage](https://hammerzzmakarena.com/) · [Goa party calendar](https://hammerzzmakarena.com/goa-party-calendar.php)
- The local preview uses Barlow Condensed for editorial headings and Zalando Sans for body and interface text. Both fonts are bundled locally. [Barlow Condensed](https://fontsource.org/fonts/barlow-condensed/use) · [Zalando Sans](https://github.com/zalando/sans)
- The UI palette in `app/globals.css` is derived from the D-DROPP wordmark, with black (`#090909`), champagne gold (`#d5c38a`), and readable ivory (`#f4ecda`). These are preview tokens, not official brand-guide values. Artwork retains its red lighting. The WhatsApp icon retains its own green for recognition.
- The sticky navigation uses a dark smoked-glass capsule with a softly blurred backdrop. A short sweep lights just the outline of hovered and focused links, while Reserve remains transparent. The capsule compacts on scroll, disables animation with reduced motion, and uses an opaque surface for reduced transparency or forced colors. The links and logo render before JavaScript. [Colors La Garriga navigation](https://colorslagarriga.com/)
- Hammerzz Club informed dated-lineup browsing. Its homepage source included one JSON-LD script with a site/page/article graph. [Hammerzz Club](https://hammerzzclub.com/)
- The logo in `public/brand/ddropp-instagram.jpg` is the official profile image. Four club photographs in `public/club/` came from two public carousels on the official account. The posts credit `@_melchy_p.h.y`. `lib/content/club-media.ts` records the source and alt text for each frame. [D-DROPP Instagram](https://www.instagram.com/ddropphammerzz/) · [Gold decks and dance floor](https://www.instagram.com/p/DgU8pbUGB7Q/) · [Red decks and crowd](https://www.instagram.com/p/DgSJsTskWWO/)
- The old Linktree and the unverified “Christopher/Chris” reference were excluded.
- The floating WhatsApp shortcut and the links in Find us and Visit open the club’s published RSVP number. The number was checked November 30, 2026. The links have no booking data or prefilled message. [D-DROPP’s December lineup](https://www.instagram.com/p/DgW9L0nxd-x/) · [WhatsApp click-to-chat guidance](https://faq.whatsapp.com/5913398998672934) · [WhatsApp icon](https://github.com/simple-icons/simple-icons/blob/develop/icons/whatsapp.svg)
- The homepage and Visit page link to D-DROPP’s Google Maps listing for current reviews and guest photos. The Directions link uses Google's routing URL and the venue's published address. [D-DROPP on Google Maps](https://www.google.com/maps?cid=11620326536129209088) · [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started)
- The floating review cards use the dated Google rating in `lib/content/guest-reviews.ts` and a credited D-DROPP photo. Update the rating and checked date together from the linked listing. Set `featuredGuestTestimonial` only when you have verified the guest's quote and approved its attribution. The preview slot is not a review and produces no review or aggregate-rating schema.
- Entry information is set per event in `lib/content/records.ts`. The MADMEN and NYE District listings specify both a ticket and an accepted ID. The Carnival listing confirms its age limit. Confirm the exact door and accessibility details with the venue. [MADMEN on District](https://www.district.in/events/madmen-live-at-ddropp-hammerzz-dec6-2026-buy-tickets) · [NYE on District](https://www.district.in/events/nye-2027-the-biggest-new-year-eve-at-ddropp-dec31-2026-buy-tickets) · [Carnival on LiveFiesta](https://book.livefiesta.com/events/the-great-indian-bollywood-carnival-at-d-dropp-hammerzz/goa)
- The hero film and red-lit venue photo use separate scroll-linked parallax ranges, with headings and links staying in normal document flow. The hero links use gesture feedback. In the gallery, the selected thumbnail grows into the lightbox and successive photos slide in the chosen direction. Without JavaScript, thumbnails link directly to the images. Reduced motion removes parallax and gallery transitions. [Parallax](https://motion.dev/examples/react-parallax) · [Gestures](https://motion.dev/examples/react-gestures) · [Lightbox](https://motion.dev/examples/js-lightbox) · [AnimatePresence](https://motion.dev/docs/react-animate-presence)
- The GSAP showcase review informed a scroll-driven shutter on the club photography, a staggered reveal for tickets as each row enters, and a gold rule above the review cards. These are adapted in the existing Motion for React and CSS, without pinned sections or a second animation library. Images and links remain usable without JavaScript. [GSAP Showcase](https://gsap.com/showcase/) · [Image wipe reference](https://codepen.io/GreenSock/pen/oNjgEjm) · [Staggers](https://gsap.com/resources/getting-started/Staggers/) · [Motion scroll](https://motion.dev/docs/react-scroll-animations)
- Source listings checked November 30, 2026. [Carnival on LiveFiesta](https://book.livefiesta.com/events/the-great-indian-bollywood-carnival-at-d-dropp-hammerzz/goa) · [MADMEN on District](https://www.district.in/events/madmen-live-at-ddropp-hammerzz-dec6-2026-buy-tickets) · [MADMEN on LiveFiesta](https://book.livefiesta.com/event/madmen-live-at-d-dropp-hammerzz) · [NYE on District](https://www.district.in/events/nye-2027-the-biggest-new-year-eve-at-ddropp-dec31-2026-buy-tickets)
- Implementation references. [Next.js JSON-LD](https://nextjs.org/docs/app/guides/json-ld) · [Next.js robots](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots) · [Next.js sitemap](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap) · [Schema.org NightClub](https://schema.org/NightClub) · [Schema.org MusicEvent](https://schema.org/MusicEvent) · [Google event structured data](https://developers.google.com/search/docs/appearance/structured-data/event) · [Motion accessibility](https://motion.dev/docs/react-accessibility)

- The hero uses two silent 11-second cuts from the supplied WhatsApp footage. The 1600 × 900 desktop edit uses full-width booth shots and pairs portrait clips side by side. The 864 × 1536 phone edit uses native portrait compositions. Both are enhanced from clips measuring 576 pixels on their shorter edge and have matching WebP posters in `public/club`. At 650px and below the player uses the portrait edit. The silent video requests inline autoplay on phones and desktops, including without JavaScript. Reduced-motion visitors see the poster. Reviewers can choose Champagne, Ember or Velvet lighting. The dance-floor section adapts the layered photo composition with D-DROPP's own credited photographs, scroll-linked offsets and a keyboard-accessible gallery. [Colors La Garriga](https://colorslagarriga.com/)
- Colors La Garriga's site renders its lead in Menda at weight 900. The preview uses independently licensed Unbounded Black for the hero, home lineup and collage instead. A pointer halo, softened hero spotlight and subtle film parallax respond to a mouse. On touch devices a tap on the empty stage produces a short light pulse. Native pointers and navigation stay intact, and reduced motion disables these effects. [Menda foundry](https://yukitacreative.com/fonts/) · [Unbounded and OFL](https://github.com/w3f/unbounded) · [Bundled license](public/fonts/unbounded-OFL.txt)

## Concept artwork

The built-in ImageGen tool produced these earlier assets. The current MADMEN image is labeled as concept artwork in the preview.

**`public/art/after-dark.webp`** (previous hero, retained in the source)

> Use case: ads-marketing. Landscape hero artwork for a private nightlife website review, original fictional space. A cinematic wide documentary photo from behind a packed nightclub crowd at midnight, strong dark burgundy black negative space across the left 45 percent for web typography, distant elevated DJ booth, radiant vermilion horizontal lights and fine stage haze primarily across middle-right with silhouetted audience hands and subtle flash reflections. Intimate architectural scale, layered visual depth, analogue 35mm grain, black shadows, dense red color, a few warm white spotlights, energetic but sophisticated contemporary Indian dance crowd, silhouettes and no identifiable faces. The dark left still has atmospheric faint texture. Wide landscape composition. No text, no logos, no watermark, no reference to an identifiable venue.

**`public/art/madmen.webp`**

> Use case: illustration-story. Original record sleeve artwork for an Indian electronic nightlife website, square. A brutalist black and vermilion red duotone print of two anonymous helmet-like chrome forms in orbit, oversized concentric speaker rings and stark halftone textures, analog screenprint, torn black paper edges, acid-red highlights. Modern underground dance music poster art, highly tactile, purely abstract and non-representational; real performers are not depicted. Dominant red with black forms and warm white metal catches. No words, no type, no logo, no watermark.

## Hostinger PHP review preview

The [PHP preview runbook](deployment/php-preview/README.md) covers exporting the production build, configuring private review access, installing it on the temporary Hostinger site, and checking the sandbox. This is a review-only package and does not replace the Next.js source or enable live bookings.

## Release checklist

- [ ] Confirm production usage for the Instagram photos and logo, or supply the brand master and cleared photos. Clear the supplied club footage for public use and approve the MADMEN concept poster.
- [ ] Approve the address and map pin, venue contact channel, entry rules, accessibility details, and event dates and policies. Supply menu content if a menu page is needed.
- [ ] Approve the production domain and ticketing destinations. Set canonical and schema IDs to the approved origin and define public sitemap and indexing behavior at launch.
- [ ] Approve the booking provider, guest fields, retention, availability and confirmation rules. Exercise failure and retry with its test credentials before enabling real transactions.
- [ ] Re-run mobile, desktop, no-JavaScript, reduced-motion, indexing, structured-data, and reservation checks with release data and configuration.
