# Creative Vision Consultancy — Website

The [Creative Vision Consultancy](https://www.cvconsultancy.co/) site refresh. The client chose **Direction A (Editorial Luxe)** with **Direction C's heading font (Fraunces)**. The three original drafts are kept for reference in [design/drafts/](design/drafts/). Motion prototypes for the next round (not part of the live site) are in [design/prototypes/](design/prototypes/): serve that folder and open `index.html`.

| | |
|---|---|
| Site | React Router 7 (framework mode, `ssr: false`), Vite, Tailwind v4. Public pages are **prerendered to static HTML** and hosted on GitHub Pages at `www.cvconsultancy.co` (DNS on Cloudflare) |
| API | Express + Postgres on Railway ([backend/](backend/)), forked from Craft Cart |
| Images | Cloudflare Images, in CVC's own Cloudflare account ("CVC Site"). Uploads are tagged `project=cvc`, and only tagged images are ever deleted. Postgres stores only delivery URLs; the site picks the `cvcthumb` (900px) or `cvclarge` (2000px) size |
| Inquiries | Dubsado embed for now; Dubsado vs. discovery-call link is still to be decided with the client ([app/lib/site.ts](app/lib/site.ts) `INQUIRY`) |

## How content gets to the site

The owner manages **services (max 10)**, **portfolio galleries (max 12, 40 photos each)**, **testimonials (max 8)** and **FAQs (max 20)** from the admin at `/admin`. She can also edit the wording and photos of fifteen **fixed page sections**: the opening of every page (label, heading, text and photo; Services and Gallery are at the end of the Services and Galleries screens, Inquire has its own), the home page's opening section and "The CVC Approach" (admin → Home page), the About page's other three sections (admin → About page), and the FAQ page's four section headings and close (admin → FAQ). Each FAQ sits in one of those four sections. Those sections can't be added to or removed. On the home page she also picks which three of her services the service cards show; each card takes its name, first paragraph and photo from that service. Everything else is hard-coded. Gallery photos are added many at a time: each one uploads on its own and is saved as it arrives, so a photo that fails (or a closed tab) doesn't cost her the others ([app/lib/admin/photo-queue.ts](app/lib/admin/photo-queue.ts)). Inquiries are not in the admin: they arrive in her Dubsado account, and the dashboard links there.

1. She saves a change in the admin. The API writes it to Postgres.
2. **Visitors see it on their next page load.** Every page is prerendered, then re-fetches its content from the public API in the browser (`clientLoader` + [app/lib/live.ts](app/lib/live.ts)), the same way Craft Cart works. If the API can't be reached, the page keeps its prerendered content.
3. **Search engines see it within a few hours.** The [deploy workflow](.github/workflows/deploy-pages.yml) rebuilds the static HTML on every push to `main` and on an hourly schedule, but GitHub delays scheduled runs under load: in practice they land every 4–8 hours. Use **Actions → Deploy site → Run workflow** to rebuild sooner. Galleries published since the last build load through the `404.html` app shell until then. If no gallery was published at build time, the build uses a browser-only gallery page ([app/routes/gallery-item-live.tsx](app/routes/gallery-item-live.tsx)), so a gallery published afterwards still opens.

If the API is down during a build, the build fails and the last good deploy stays up.

## Local development

You need Node 22 and a local Postgres.

```bash
# API
cd backend
cp .env.example .env            # defaults work against local Postgres
createdb cvc && npm install
npm run migrate
npm run seed -- --placeholders  # brief copy + stand-in photos
npm run dev                     # http://localhost:8080

# Site (in another terminal, from the repo root)
npm install
npm run dev                     # http://localhost:5173
npm run build                   # exactly what GitHub Pages serves (needs the API running)
npm run preview                 # serve it the way GitHub Pages does
```

The admin is at http://localhost:5173/admin. Sign in with an address from `ADMIN_EMAILS`. Without the `LOOPS_*` keys no email is sent: the API prints the login link to its console instead, so open it from there. There is no other way in, locally or in production. Without Cloudflare keys, uploaded photos are kept inline as data URIs (local only; production refuses them).

`npm run seed` without `--placeholders` loads only real content from the brief: six published services, and seven gallery drafts with no photos. That is what production gets.

### Tests

```bash
cd backend && createdb cvc_test && npm run test:migrate && npm test
npm run typecheck   # site
npm test            # site: the admin's photo upload queue
```

The backend suite runs against a real Postgres. It refuses to run unless the database name contains "test", because it truncates every table.

## API

Public (published rows only, in the owner's order): `GET /services`, `GET /portfolio`, `GET /portfolio/:slug`, `GET /testimonials`, `GET /faqs`, `GET /sections` (the fixed page sections, keyed by section), and `GET /home-features` (the services picked for the home page cards, in card order; empty or draft picks are left out).

Admin (magic-link session from `POST /admin/auth/request {email}`, emailed through Loops):

| Route | |
|---|---|
| `GET/POST /admin/{services,portfolio,testimonials,faqs}` | List with `{count, limit}`; create. Over the cap returns `409 {code: 'limit_reached'}` |
| `GET/PATCH/DELETE /admin/{…}/:id` | Edit only the fields sent; delete removes its Cloudflare images after commit |
| `PUT /admin/{…}/order {ids}` | Full new order. A stale list gets `409` |
| `POST /admin/portfolio/:id/photos {add, remove_ids}` | One transaction; capped at 40 per gallery |
| `PUT /admin/portfolio/:id/photos/order`, `PATCH …/photos/:photoId {alt}` | Photo order and descriptions |
| `accent` on a gallery | One of `blush`, `sage`, `champagne`, `dusk`, `clay` (default `blush`). Tints its card on `/gallery`, its page header and its home tile. Tones live in `app/app.css` and [app/lib/accent.ts](app/lib/accent.ts) |
| `GET /admin/sections`, `PATCH /admin/sections/:key` | The fixed page sections (`home_intro`, `home_approach`, `about_story`, `about_owner`, `about_culture`, `about_header`, `services_header`, `gallery_header`, `inquire_header`, and `faq_header`, `faq_general`, `faq_planning`, `faq_booking`, `faq_experience`, `faq_closing`): small label, heading, text (blank line = new paragraph), photo and its description. `home_approach` has three `items` (`{title, text}`) and no photo; `about_culture` has a second photo (`image2_url`, `image2_alt`). No create or delete. A section with no photo shows the site's built-in one (`BUILT_IN` in [app/lib/sections.ts](app/lib/sections.ts)), or the portrait placeholder on About |
| `GET /admin/home-features`, `PUT /admin/home-features {service_ids}` | The three home page service cards. The PUT sets all three at once (so two cards can swap) and needs three different published services. Deleting a picked service empties its card |
| `POST /admin/upload {data, kind}` | Base64 image to Cloudflare Images (`503` if not configured) |

## Deploy

- **Railway** (project "CVC Backend"; live API at `https://api-production-c4eae.up.railway.app`):
  - Postgres 18 service, private network only (no public TCP proxy).
  - `api` service, deployed by Railway itself on every push to `main` that changes `backend/`. Its settings live in Railway's dashboard: source this repo, branch `main`, root directory `/backend`, watch path `/backend/**`, health check path `/health`. `npm start` runs migrations first, and a deploy that fails its health check never replaces the running one. Leave "Wait for CI" off: GitHub apps on this repo leave checks queued forever, so Railway would skip every deploy. CI already runs on the pull request. To run one-off scripts inside it, use `railway ssh --service api node scripts/seed.js`.
  - Env vars are listed in [backend/.env.example](backend/.env.example). `ALLOWED_ORIGIN` takes a comma-separated list: `https://www.cvconsultancy.co,https://cvconsultancy.co`. Add an origin here before serving the site from anywhere else (an `https://*.example.com` entry matches one subdomain level). Visitors' browsers call the public API, so a missing origin means pages silently show their last-built content. `ADMIN_APP_URL` is where a login link lands: `https://www.cvconsultancy.co/admin`.
  - Admin sign-in emails go through Loops (`LOOPS_API_KEY`, `LOOPS_MAGIC_LINK_TEMPLATE_ID`; the template uses the data variable `loginUrl`). `ADMIN_EMAILS` is the allowlist: `hello@cvconsultancy.co` and `cameron@blacktagdevs.com`.
- **Cloudflare Images:** the `CF_*` vars on Railway point at the "CVC Site" account. The two sizes were created once with `railway ssh --service api node scripts/setup-image-variants.js`. It's safe to re-run if a size changes in [backend/src/lib/images.js](backend/src/lib/images.js).
- **GitHub Pages** ([.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml)), live at https://www.cvconsultancy.co:
  - Repo Settings → Pages → Source is **GitHub Actions**, custom domain `www.cvconsultancy.co`, HTTPS enforced. Every push to `main` deploys, and so does the hourly schedule (which GitHub often runs hours late).
  - Repo variables: `VITE_API_BASE_URL` points the build at the API, and `BASE_PATH=/` because the site sits at the domain root. (Without the variable it builds for the old project URL, `/creative-vision-consultancy/`.)
  - Cloudflare DNS for `cvconsultancy.co`: four `A` records on the apex to GitHub Pages (`185.199.108–111.153`) and `www` as a `CNAME` to `blacktagdevs.github.io`, all **DNS only** (grey cloud), so GitHub issues and renews the certificate. GitHub redirects the apex to `www`. The MX and TXT records are the client's Google Workspace mail; leave them alone.
  - The old domain, `creativevisionconsultancy.com`, is on Squarespace. Its redirect to `www.cvconsultancy.co` is set up there, not here.
  - [scripts/assemble-pages.mjs](scripts/assemble-pages.mjs) lifts the prerendered pages beside the assets and copies the SPA fallback to `404.html`, so `/admin` and any other non-prerendered path loads the app. It also writes `robots.txt` (keeps crawlers out of `/admin`) and `sitemap.xml`, which lists exactly the pages that build prerendered, so each published gallery is in it from the next rebuild on.

## Design versions

Two looks are built from one codebase, chosen at build time with `VITE_DESIGN` ([app/lib/design.ts](app/lib/design.ts)):

| `VITE_DESIGN` | |
|---|---|
| not set | The original still look |
| `quiet` | **Live.** The same layouts with motion, and the living gallery |

Content, admin and API are shared. The motion layer is [app/lib/motion.ts](app/lib/motion.ts) and [app/motion.css](app/motion.css); visitors who ask for reduced motion get still pages. The live site's version is set by `VITE_DESIGN` in [deploy-pages.yml](.github/workflows/deploy-pages.yml); remove that line to go back to the still look.

**The preview service on Railway** (`cvc-quiet`) is created and updated by [scripts/deploy-previews.sh](scripts/deploy-previews.sh). It runs from the repo root with Railway's defaults (`npm run build`, `npm start`), and the variables `VITE_DESIGN=quiet`, `VITE_API_BASE_URL` and `BASE_PATH=/`. It only reads the public API, and sends `noindex` so search engines skip it. The site leaves out a section or the FAQs if the API doesn't have them yet. Unless the preview's address is in the API's `ALLOWED_ORIGIN`, it shows the content from its last build.

## Content notes

- The home hero is one silent looping clip that fills the screen, cut wide for computers and upright for phones and upright tablets, 2 to 3 MB each, served from `public/video/` with the rest of the site, so there is no video host or bill. To swap one, replace its `.mp4` (H.264, no sound; `wide` 1440 x 808, `tall` 720 x 1280) and its `.webp` first-frame still; see [app/components/HeroFilm.tsx](app/components/HeroFilm.tsx). The footage is used with approval. Then run [scripts/hero-loops.sh](scripts/hero-loops.sh): it makes the `-loop.webp` moving images shown when Safari refuses to autoplay (Low Power Mode, or autoplay turned off), 3 to 4 MB, downloaded only then.
- Intro, about and services fallback photos are the client's own, from the brief PDF (`public/images/`).
- The logo (`public/images/logo.png`, via [app/components/Logo.tsx](app/components/Logo.tsx)) is the client's 500px PNG with its empty margins cropped. It's in the nav, footer, admin header and sign-in screen; over the home hero it is flattened to white. The favicon is still the "CVC" monogram, because the script wordmark is unreadable at 16px.
- The social/corporate and consulting teaser photos on the home page are Unsplash stand-ins, marked `IMAGE:` in [app/routes/home.tsx](app/routes/home.tsx).
- The owner portrait on About is a placeholder until she uploads one in admin → About page.
- The FAQ page's layout, headings and questions are from the example she sent; its answers, and the About page's "Rooted in Culture" text, are starting copy written from what the site already said (migrations 005 and 006), not words she supplied. "Am I required to use your preferred vendors?" starts hidden, because its answer is a policy she needs to confirm. The FAQ header photo is from her Chelsie & Tanner Dixon gallery. She can change all of it in the admin.
- Copy edits from the brief: "birthdays celebrations" became "birthday celebrations"; "Month of Coordination" became "Month-of Coordination".
- Service descriptions are plain text (blank line = new paragraph) plus an optional bullet list. That was chosen over rich text so nothing she pastes can inject markup into the prerendered pages.

## Status

- [x] Backend: schema, caps, ordering, photos, Cloudflare Images, auth (73 tests)
- [x] Public pages: Home, About, Services, Gallery + gallery pages, FAQ, Inquire; responsive, prerendered
- [x] Admin UI (login, dashboard, galleries with photos and color, services, testimonials, FAQs, Home, About and Inquire page sections, home page service cards)
- [x] Railway: Postgres + API deployed, real brief content seeded (services published, galleries as drafts)
- [x] GitHub Pages: deploying from Actions, live at the project URL
- [x] Cloudflare Images: keys on Railway, image sizes created, upload/resize/delete verified
- [x] Loops: magic-link email live; admin sign-in is email-link only
- [ ] Custom domain: `www.cvconsultancy.co` on GitHub Pages; `creativevisionconsultancy.com` redirect on Squarespace
- [ ] Client inputs: Dubsado decision, owner portrait/name, real reviews, social links, event photos
