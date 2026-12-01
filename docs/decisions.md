# Decisions & Trade-offs

Short log of architectural decisions. Newest at the bottom. Feeds the README section “Decisions & Trade-offs”.

## 001 – The AI suggests, the code calculates

The LLM only extracts line items and proposes a category. CO₂e is computed deterministically
(`quantity × co2e_per_unit`) in pure, unit-tested functions, and every result is traceable to a
factor and its source. AI output is always validated with Zod before it is persisted.

## 002 – oxlint instead of ESLint

The Vite template ships TypeScript 7 (native compiler). `typescript-eslint` currently supports
TypeScript `<6.1`, so ESLint would have forced a TypeScript downgrade. oxlint covers the rules we need
(`react`, `react-hooks`, `jsx-a11y`, `typescript`, `import`, `vitest`) natively, is much faster and
works with TS 7. Prettier stays responsible for formatting.

**Update:** oxlint's type-aware mode (`oxlint-tsgolint`, built on the native TS compiler) now works
with TS 7 and runs in `npm run lint` – `no-floating-promises`, `no-misused-promises`,
`no-unsafe-type-assertion` and friends. It found three forms that passed an unhandled promise to
`onSubmit` and several unchecked casts of external data.

## 003 – Strict TypeScript beyond `strict`

`noUncheckedIndexedAccess` and `noImplicitOverride` are on. `exactOptionalPropertyTypes` is off:
it causes friction with Radix/shadcn and React Hook Form typings for little gain in this project.

## 004 – Grants decide _what_, RLS decides _which rows_

Supabase no longer grants table privileges in `public` automatically, so the migration grants
explicitly and minimally. Column-level grants keep server-owned fields out of the client's reach:
users cannot set `receipts.status` on insert, choose a `user_id`, or create global
`category_mappings`. `TRUNCATE` (which bypasses RLS) is revoked. `anon` can only read
`emission_categories`.

## 005 – Receipt status transitions guarded in the database

The edge function (`service_role`) drives `pending → processing → review | failed`. A trigger allows
end users only `review → done` (confirm) and `failed → pending` (retry). This holds even if a
client bypasses the UI.

## 006 – `line_items.user_id` is denormalized, but kept consistent

`line_items` carries `user_id` so RLS policies don't need a join. A composite foreign key
`(receipt_id, user_id) → receipts(id, user_id)` makes it impossible to attach items to someone
else's receipt.

## 007 – Database behaviour is tested with pgTAP

`supabase/tests/database` checks RLS, grants and status transitions per role. CI runs them against
a fresh database and also fails when `src/types/database.ts` is out of date with the migrations.

## 008 – Magic link with PKCE; session in context, not in TanStack Query

The magic link uses the PKCE flow: the link returns a one-time `?code=` that supabase-js exchanges
itself, so no tokens appear in the URL or browser history. Trade-off: the link must be opened in the
browser where it was requested; the callback page explains this.

The session is client state owned by supabase-js (`onAuthStateChange`), so it lives in a small
context instead of TanStack Query. On sign-out the query cache is cleared so no data of the previous
user remains.

The "return to" path survives the round trip through the mail client in `localStorage` and is
sanitized to same-origin paths (no open redirect).

## 009 – Realtime patches the query cache instead of refetching

Status changes from the processing pipeline arrive via Supabase Realtime (`postgres_changes`,
filtered by `user_id`, RLS still applies). Each event is merged into the TanStack Query cache by a
pure, unit-tested function (`applyReceiptChange`), so the list updates without a network round trip.
After every (re)subscribe the list is refetched once, so events missed while offline are not lost.

## 010 – Upload: file first, then row; cleanup on failure

The file is uploaded to `<user_id>/<uuid>.<ext>` (storage policies check the first folder), then the
`receipts` row is inserted with status `pending`. If the insert fails, the file is removed again.
Deleting goes the other way: row first (line items cascade), then the file. A leftover file is only
logged; an orphaned row pointing to a missing file would be worse.

File type detection prefers the MIME type and falls back to the extension, because browsers report
CSV as `application/vnd.ms-excel` or `''` and HEIC often as `''`. PDFs are accepted by the bucket
but not offered in the UI yet (not in MVP scope).

## 011 – Emission factors: ifeu 2020 for food, BAFU 2026 for fuel, seeded by migration

Food factors come from ifeu (2020), _Ökologische Fußabdrücke von Lebensmitteln und Gerichten in
Deutschland_ – CO₂ footprints "at the supermarket checkout" in Germany, reference year 2019. It is
German, covers ~200 products and is published by the UBA's contractor; global averages such as
Poore & Nemecek (2018) are much higher for animal products (e.g. beef 99 vs. 13.6 kg CO₂e/kg)
because they reflect global production mixes. Every row stores the exact table and line number
(`source`) and the PDF URL (`source_url`), so each result can be traced back to a single number.

Fuel factors come from the BAFU fact sheet (January 2026): 2.32 kg CO₂/l petrol, 2.62 kg CO₂/l
diesel.

**Trade-offs / known limitations**

- System boundaries differ: food values are life-cycle values, fuel values cover combustion only
  (no upstream emissions, which would add roughly a quarter).
- Beverages and milk are reported per kg and stored per litre (density ≈ 1).
- Eggs are stored per piece, derived as 3.0 kg CO₂e/kg × 60 g per egg (assumption).
- Some categories use a reference product (e.g. frozen vegetables → frozen broccoli).
- Spend-based factors (CO₂e per EUR) for bank CSV exports are **not** seeded yet; a source still
  has to be chosen.

The factors are seeded in a migration (idempotent `on conflict (slug) do update`), not in
`seed.sql`: they are reference data needed in every environment, and `supabase db push` does not
run the seed file.

## 012 – One pure calculation module, shared with the edge function

`supabase/functions/_shared/emissions/` contains the only CO₂e formula (`calculateCo2e`), unit normalization,
product-name normalization for `category_mappings` and rounding. It has no dependencies and uses
`.ts` import extensions; the app imports it via the `@shared/*` alias and the Deno edge function
imports the same files. It lives under `supabase/functions/` because the local edge runtime only
mounts that folder. An oxlint override blocks any import from outside the module. The generated
database types live there too (`_shared/database.types.ts`, re-exported by `src/types/database.ts`).

- Results are a discriminated union: missing quantity, missing price or a unit mismatch (e.g.
  pieces vs. kg) fail explicitly, so the item is sent to the review screen instead of getting a
  guessed number. kg ↔ l is accepted and flagged as `density_1`.
- Rounding to the DB precision (4 decimals) shifts via the decimal exponent, because
  `Math.round(x * 1e4)` rounds 12.34565 down (binary 12.3456499…).
- A type-level test asserts that the domain `EmissionUnit` equals the generated DB enum.

## 013 – MVP: photo receipts only

CSV bank exports and PDFs are out of scope for now. Bank exports only contain totals per merchant
("REWE 54,30 €"); they would need spend-based factors (kg CO₂e per EUR), and there is no open,
ready-to-use table for Germany (EXIOBASE would have to be mapped to consumption categories
first). The upload, the validation and the storage bucket accept images only; a check constraint
enforces `source_type = 'photo'`. The `receipt_source` enum keeps `csv` and `pdf` for later.

## 014 – Processing pipeline: client trigger, atomic claim, background work

- After the upload the client calls the `process-receipt` edge function. The function validates the
  JWT (`auth.getUser`, works with legacy and asymmetric keys – hence `verify_jwt = false`), then
  claims the receipt with a single conditional update (`pending → processing`). A second call gets
  409, so double clicks or retries cannot process a receipt twice.
- It answers 202 immediately and continues with `EdgeRuntime.waitUntil`, so closing the tab does
  not cancel the work. The UI follows the status via Realtime. If starting fails, the receipt stays
  `pending` and the list offers "Analyse starten".
- `LlmProvider` has a Gemini and a Groq implementation plus a deterministic mock (local
  development, E2E tests, demo without keys). `generateWithFallback` retries 429/5xx with
  exponential backoff and full jitter, then moves to the next provider. Output that fails Zod
  validation also moves on to the next provider instead of being stored.
- Model ids are configuration (`GEMINI_MODEL`, `GROQ_MODEL`), because free-tier model names
  rotate – `gemini-2.5-flash` was closed to new users shortly after the first deploy; the default
  is now `gemini-3.8-flash`. On Groq the only vision model left is `qwen/qwen3.8-27b` (preview);
  `llama-4-scout` had disappeared. Tested with a rendered receipt: correct categories, weights,
  multi-packs and ignored deposits in ~1.7 s, but the free plan's 8k tokens/minute allow only about
  one receipt per minute – fine for a fallback, not for a primary provider.
- Every provider call has a 30 s timeout. A timeout is not retried on the same provider (it already
  used the budget) but moves on to the next one; network errors and 429/5xx are retried with backoff.
  Edge functions have a wall-clock limit, so a hanging model must not consume it.
- Learned `category_mappings` (user before global) override the model's category and get
  confidence 1. For photos the model is still needed to read the receipt, so "known names don't
  go to the AI" applies to the categorisation, not to the extraction.
- The daily quota is consumed atomically in Postgres (`consume_ai_quota`) right before the LLM
  call; only `service_role` may execute it.
- Re-processing replaces earlier line items, so a retry is idempotent.

## 015 – Review: per-item forms, same formula, corrections are learned

- Every line item is its own small form (React Hook Form + Zod). The CO₂e preview uses the same
  `calculateCo2e` as the pipeline, so what the user sees is exactly what gets stored, together
  with the factor and a link to its source.
- Items are flagged (not re-sorted) when the category is missing or uncertain (confidence < 0.7)
  or no CO₂e could be calculated. Re-sorting after each save would move the row being edited.
- Changing the category upserts a user mapping (`normalized_name → category`); the next receipt
  with the same product skips the model's guess. The upsert needs an update grant on
  `normalized_name`, RLS still limits it to the user's own rows.
- "Beleg bestätigen" marks all items as reviewed and moves the receipt `review → done` – the only
  transition besides retry that the database allows for users. Only `done` receipts count in the
  dashboard.

## 016 – Dashboard: SQL views, one hue, traceable alternatives

- Aggregation happens in `security_invoker` views (`line_item_emissions`, `monthly_totals`,
  `monthly_emissions`), so RLS applies and the client only fetches small result sets. Only `done`
  receipts count; the effective date is the purchase date, falling back to the upload date.
- Charts follow a data-viz checklist: everything shown is magnitude, so it uses **one sequential
  hue** (validated reference palette) and carries identity in labels, not colour. The trend is a
  Recharts bar chart with tooltip and a table view; the running month is drawn lighter because it
  is incomplete. The category breakdown is plain HTML bars with direct value labels – six sorted
  values don't need an SVG chart. The goal status uses icon + text, never colour alone. No dual
  axes. The "previous month" tile compares two _complete_ months; comparing with the running month
  would always look like a big drop early in the month.
- Screenshots of every page (desktop + mobile) were reviewed before shipping; that is how the
  misleading month comparison and a too-narrow bar chart were caught.
- Alternatives are like-for-like swaps in the same unit (e.g. ground beef → soy patties, milk →
  oat drink). Savings are computed from the same factors and cite their ifeu table row; products
  without an own category (e.g. tap water, soy yoghurt) carry their ifeu factor inline.
- The monthly goal is saved with update-or-insert because users may only update
  `target_co2e_kg`; an upsert would also write `period`.
- Feature pages are lazy routes; Recharts, React and Supabase are separate vendor chunks
  (entry chunk 1.2 MB → 199 kB). A route error boundary asks for a reload when a chunk is gone
  after a deploy.

## 017 – Demo account as a database function; E2E against the real stack

- `private.reset_demo_data(user_id)` (migration) creates six months of receipts relative to today
  plus one receipt waiting for review. Locally `seed.sql` creates the demo user and calls it; in
  production the same function runs once from the SQL editor (optionally nightly via `pg_cron`).
  The demo user signs in with a password from public env vars and has a low AI quota.
- Playwright runs against local Supabase and the edge function with the mock LLM: magic link via
  Mailpit → upload → Realtime status → review → dashboard total, on desktop and mobile. An axe scan
  (WCAG 2.1 AA, serious/critical) covers login, dashboard, receipts and review – it caught a
  focusable chart inside an `aria-hidden` container.

## 018 – Real receipts rarely show amounts: estimate, mark, learn

A real Kaufland receipt showed the limit of the first version: packaged goods carry their size on
the package, not on the receipt, so only 3 of 13 items got a CO₂e value.

- The model may now suggest a typical pack size (`estimated_quantity`) when the receipt shows no
  amount. The code still does the calculation; the amount is stored with
  `quantity_source = 'estimated'` and flagged in the review ("Menge geschätzt"). Same receipt
  afterwards: 10 of 12 items with a value.
- Order of precedence for amounts: printed on the receipt → learned from the user → estimated.
  For categories: user mapping → global mapping → model.
- **Learning covers amounts, not only categories.** Saving an item (changed or "Passt so") and
  confirming a receipt store category and amount as the user's mapping. A learned amount is only
  used when the receipt shows none, so weighed goods keep their printed weight. A correction is
  also applied right away to other open items of the same product.
- Deposit and empties ("Pfand", "Leergut") are filtered in code; the prompt alone missed
  "Pfandartikel".
- Limitation: learning is keyed by the normalized product name, so the same product with a
  different abbreviation at another store ("Ferr.Duplo" vs. "FERRERO DUPLO") is learned separately.

## 019 – Ready meals per portion, pet food with a weaker source

- **Ready meals** use ifeu 2020, table 6 (dishes "ready on the plate", kg CO₂e per portion), by main
  ingredient: beef 2.6, meat 1.6, fish 0.6, vegetarian 1.0, vegan 0.9. The unit is one portion
  (`piece`); the model estimates portions (e.g. an 800 g can ≈ 2). Limitation: the ifeu dishes are
  home-cooked for a 4-person household, not industrially produced.
- **Pet food** uses the French government calculator Nos Gestes Climat (ADEME): 2.5 kg CO₂e/kg as
  the average for cat food (dry 1.5, premium/wet 4.5), based on "The global environmental paw print
  of pet food" (2020). This is weaker than the ifeu values: no German study, no per-kg value for dog
  food, and the source page is not fully consistent about its average. It is still better than
  leaving pet food out of the footprint.
- Prompt context: section headers on the receipt ("SB - Wurst") now inform category and pack size,
  and deposit lines hint at the number of bottles. Plausibility rules such as "price ÷ amount must be
  a realistic price per kg" are only partly followed by the model – estimates stay flagged for review.

## 020 – Hardening pass

- **Atomic processing:** `claim_receipt` and `complete_receipt_processing` (service_role only) claim
  a receipt and write its result in single statements/transactions. Before, a crash between
  "delete old items", "insert new items" and "set status" could leave a receipt half written.
- **Crash recovery:** a receipt stuck in `processing` for more than 5 minutes (function killed) can be
  claimed again; the list offers "Analyse starten" for it.
- **Smaller uploads:** photos are downscaled in the browser to JPEG with a 2048 px long edge
  (4032×3024 / 2.5 MB → 2048×1536 / 0.5 MB in a real browser test). Faster uploads, fewer LLM
  timeouts, fewer tokens. Formats the browser cannot decode (HEIC outside Safari) are uploaded as is.
- **Validate, don't cast:** responses from Gemini, Groq and Mailpit (E2E) are parsed with Zod; router
  state and chart payloads use type guards. No `as` on external data remains.
- **Dead code:** `knip` runs in CI; unused exports and helpers were removed.
- **CSP** and other security headers for the Vercel deployment.

## 021 – Live processing view and visual identity

- **Full-screen live view** (`/receipts/:id/live`) right after an upload: five steps (upload, read,
  check, match, calculate), each labelled _KI_ or _Code_, so "the AI suggests, the code calculates"
  is visible. The whole screen fills as the progress bar; the result is "printed" on a receipt.
- **Honest progress:** the edge function writes `receipts.processing_step` and `ai_provider`
  (service_role only, via Realtime to the client). A provider fallback shows up in the protocol.
  Within a step the fill creeps towards 90 % and slows down – it never claims "done" early.
- **Pacing:** the steps after the AI call take milliseconds. The client shows every step for at
  least 650 ms (`usePacedStep`) and prints the line items once they are loaded. Steps are shown in
  the order they really ran, just not faster than a person can follow.
- **Per-receipt totals** come from a `security_invoker` view (`receipt_totals`), not from summing
  line items in the browser.
- **Look:** ink + lime signal colour + receipt paper, Geist and Geist Mono (self-hosted; the CSP
  only allows `font-src 'self'`). Animations use `transform`/`opacity` only and respect
  `prefers-reduced-motion`.
- **Bundle:** chunk groups no longer capture shared dependencies recursively; before, every page
  preloaded the chart library (~84 kB gzip) through a shared helper.

## 022 – Line items keep the receipt order

All items of a receipt are written in one insert and share `created_at`, so sorting by
`(created_at, id)` was effectively random. Correcting is easiest when the list reads like the
photo, so `line_items.position` stores the line on the receipt: the prompt asks for top-to-bottom
order and `complete_receipt_processing` numbers the array `with ordinality`. Existing rows were
backfilled with the old tie-break (their real order is unknown).

## 023 – Analysis in a dialog over the receipt page; line editor and category picker

Supersedes the full-screen live view of 021 (layout only; honest progress and pacing stay).

- **One page per receipt:** `/receipts/:id` is where a receipt is checked; while it is analysed
  the progress runs in a dialog on top (bottom sheet on phones). The live view's "printed
  receipt" was a read-only copy of the review list – now the dialog hands over to the real,
  editable list. Closing the dialog never stops anything; the page shows a placeholder with
  "Fortschritt anzeigen", the dock shows progress elsewhere.
- **Line editor:** lines in receipt order, collapsed to one row each; the first open line starts
  expanded and saving moves on to the next open one. Forms stay mounted while collapsed so an
  unsaved change survives, and they take server updates (`values` + `keepDirtyValues`), so a
  correction learned on one line shows up on the others right away.
- **Category picker:** an ARIA combobox (search field keeps focus, `aria-activedescendant`),
  because options need icon, factor and an intensity hint, which `<select>` cannot render.
  Suggestions come from the receipt text (label words + a small keyword list such as
  Gouda → Käse); compound words only match at their start or end ("tomaten" ≠ "mate").
  Intensity is shown for kg/litre factors only – per-piece factors are not comparable.

## 024 – Skip overloaded models instead of retrying them

`gemini-3.8-flash` answered 503 "high demand" on almost every request (free tier, Nov 2026);
three backoff retries cost ~20–30 s before Groq took over, every time. A 503 now moves on to the
next provider immediately (429 and other 5xx are still retried), Gemini gets a 20 s timeout and
the default model is `gemini-3.5-flash`. `GEMINI_MODEL` accepts a list, so a newer model can be
tried first without making it the only Gemini option. Failed attempts before a successful
fallback are logged (`llm_fallback`) – before, they were invisible.

## 025 – Progress dialog speaks to users, not developers

The dialog of 023 showed "KI/Code" labels, provider names, fallbacks, timings and a log –
interesting for us, noise for someone uploading a receipt. Now: steps in plain language with
one explaining sentence for the running step, a neutral "dauert etwas länger" when a fallback
happens, and a receipt drawn in HTML/CSS that fills up as the analysis goes on (blank → read →
lines print → categories → CO₂e count up → "Fertig" stamp). The dialog is wider (two columns:
receipt and steps; on phones a bottom sheet with a one-line step indicator). Provider names are
no longer shown anywhere in the UI; they stay in the database and logs.

## 026 – Dark mode

Follows the system by default; a header menu switches between light, dark and system (stored in
`localStorage`, failures ignored). `public/theme-init.js` applies the class before the first
paint – an external file because the CSP forbids inline scripts. The dark palette is selected,
not flipped: ink background, lime as primary action, the receipt paper stays light. Chart bars
use one green ramp per mode (validated: light end ≥ 2:1 on the card surface in both modes).
Status colours moved from hex literals to tokens (`success-soft`, `danger-*`).

## 027 – Dashboard widgets rethought

The old dashboard was nine equal cards. Now one hero (ink in both themes): the running month,
a projection to month end (only from day 7 – earlier it is noise) and the last complete month
against the one before, next to a goal ring with a text status; the goal is edited in a dialog
that suggests the average of the completed months. Beside it the next step (receipts waiting
for review, otherwise an upload) and key figures of the range from the receipts already in the
cache (no new SQL). Trend in one green ramp with a swatch legend; areas, hotspots and swaps use
the category icons and group colours of the picker, so identity never relies on bar colour.
"Alternativen" became "Sparpotenzial" with the summed saving for what was actually bought.

## 028 – Data basis page: every factor, visible and exportable

The factors were only visible one at a time while picking a category. The new page "Datenbasis"
(`/datenbasis`, main navigation) lists all of them, grouped, with value, unit and the exact source
(table and row of the study, linked), the three sources with their factor counts, and the known
limits (averages per category, life-cycle vs. combustion-only boundary, per-piece assumptions). A
CSV download gives the same table as a snapshot of the data basis.

Completeness is guarded on three levels instead of trusted: `fetchCategories` asks for the exact
row count and fails if fewer rows arrive (a server row limit would otherwise cut the table
silently); groups the UI does not know are appended, never dropped; and the E2E test compares the
rendered rows with the total the server reports (`content-range`) and requires a source link on
every row. A factor without a link is flagged on the page. This is the reference table only; a
per-line-item snapshot is not needed because of decision 029.

## 029 – Emission factors are a fixed state, no per-item snapshot

The factors are transcribed from the studies into migrations (nothing is fetched at runtime) and
are **not updated** after publication – this is a portfolio project, a frozen state is enough. A
stored `co2e_kg` therefore always equals quantity × the factor in the table, and a per-line-item
snapshot of the factor (which only protects against later factor changes) would add columns and a
backfill for no benefit. If a factor ever has to change, the snapshot becomes necessary first:
otherwise old receipts keep the old result while the table and every edited item use the new one.
New categories can be added without that problem. The data basis page states the freeze.

## 030 – The range switch gets its own section and no longer reloads

The switch sat in the page header but only changed part of the page (trend, areas, key figures,
hotspots, swaps); the hero – the running month, the projection and the goal – never moved, and
its goal hint secretly followed the range. Switching also replaced the whole page with skeletons,
because every query key contained the range.

Now: the switch lives in an "Auswertung" section below the hero and says what it controls. Monthly
totals and area totals are loaded once for 12 months and sliced in the browser (no request, no
loading state); only the hotspots depend on the range and keep the old list, dimmed, until the new
one arrives (`keepPreviousData`). The goal hint uses a fixed basis of six months.

## 031 – Failed analyses explain themselves; the AI classifies, the code words it

Before, every problem ended in one of two sentences. Now the model also reports what it sees:
`document_type` (receipt / not a receipt), `currency` and `issues` (unreadable, cut off, several
receipts, no food). It never writes the user-facing text. The code decides (`assessExtraction`),
stores a machine-readable `receipts.error_code` and `receipts.notes`, and the UI turns those into
concrete help (`failure.ts`): what is wrong and what to do – a retry only where it can help (service
hiccup), a new photo where the photo is the problem, nothing pointless in between.

- Foreign receipts are read as well (item names are translated by meaning); prices of a non-EUR
  receipt are dropped instead of being shown as euros.
- Very long receipts: the browser resize keeps the short side at 1000 px (up to 4096 px long)
  instead of squeezing a tall photo to 2048 px, where the text would be unreadable.
- A receipt that only had deposits or discounts now fails as "no items" instead of an empty review.
- The upload flow (file input, upload, progress dialog) moved from the receipts page into one
  provider in the layout, so any page can start it – see the header and dashboard buttons.
- `complete_receipt_processing` / `claim_receipt` were redefined on the latest versions (progress
  step, item positions); the pgTAP suite caught an earlier draft that would have dropped those.

## 032 – Upload from anywhere, with a sample receipt

"Beleg hochladen" is in the header on every page, in the dashboard's next-step card and in its
empty state, and on the receipts page – all start the one shared upload flow (031). A visitor
without a bon at hand can use "Beispielbeleg ausprobieren": it uploads `public/sample-receipt.png`
through the normal flow, so the real pipeline is shown, not a mock. The file is a **placeholder**
(rendered from HTML, clearly labelled); replace it with the real photo and, if the extension
changes, `SAMPLE_RECEIPT` in `upload/sample-receipt.ts`. A missing file is reported ("noch nicht
verfügbar") instead of being uploaded as the app's HTML.

## 033 – Account page, avatar menu, deleting everything

The header's e-mail and sign-out button became an avatar menu (initials of the name or e-mail):
account page, appearance (theme moved here; signed-out visitors keep the toggle) and sign-out.
The account page shows profile (optional name), usage (receipts, confirmed, CO₂e, products,
today's analyses against the daily limit), a JSON download of all stored data (portability) and
"Konto löschen".

Deleting runs in the edge function `delete-account` with the service role, because the photos live
in Storage and SQL cannot remove them: files first (a failure leaves the account intact), then
the auth user; profile, receipts, items, mappings, goals and usage follow by `on delete cascade`.
The shared demo account is refused (`DEMO_EMAIL`, also checked in the UI). The page needs the
typed word "löschen" – the e2e test deletes a real user and signs up again with the same address.

Impressum and Datenschutz are public pages with a footer link. Operator details are **not
invented**: `legal-config.ts` holds `null` placeholders that render as visible marks plus a
warning until filled in. The privacy text is a draft from what the app actually does (Supabase,
Vercel, Gemini/Groq on free tiers, no tracking); it is not legal advice – have it checked before
publishing.

The destructive button variant now uses the danger tokens: red text on a faint red tint was below
4.5:1 (axe found it on the new page).

## 034 – Accuracy is a placeholder until measured; small hardening found on the way

The AI's accuracy is not claimed anywhere until measured by hand: `accuracy.ts` holds `null`s that
render as "noch nicht gemessen" on the Datenbasis page, and the README table has dashes. One file
feeds the page; entering the numbers is the only step left.

Found and fixed while building: dashboard cards were 13 px wider than a 360 px phone (grid items
need `min-w-0`); the swap rows cut long category names; the manifest had only an SVG icon (PNG 192
and 512 added, plus an upload shortcut); axe caught a `<p>` inside a `<dl>` in the new card.
Security look at what is new: the upload bucket enforces size and image types server-side, users
only reach their own folder, `error_code`/`notes` are not writable by users (pgTAP), no secrets in
the Git history, no `innerHTML`. CORS on the functions is `*`, which is fine because they are
token-authenticated, not cookie-based.

## 035 – Manual entry, duplicate warning and coverage

**Manual entry.** Clients still cannot insert a `status`, so a receipt typed in by hand is created
by `create_manual_receipt()` (security definer, always the caller's own row, `source_type =
'manual'`, no file, straight to `review`). A failed photo receipt can be taken over with
`start_manual_entry()` – only from `failed`, so a receipt in progress cannot be hijacked; the photo
stays next to the form. Typed lines go through `buildNewItem`, which uses the same `computeCo2e` as
the review, and carry a `normalized_name`, so they feed the learning loop like any other line. The
form requires a category: a line without one would only add noise. Users may now insert
`position` and `reviewed` on their own lines; both are harmless (they could already update them).

**Duplicates.** A match is the same merchant (case and spaces ignored), the same day, the same
number of lines and the same price sum. No photo hash: two photos of the same receipt never share
bytes, and receipts are resized client-side. The check is a `security invoker` SQL function, so RLS
keeps it to the user's own receipts. It is shown only while a receipt is in review – once confirmed,
keeping both is the user's decision – and "Trotzdem behalten" hides it for the visit, no extra
column.

**Coverage.** The factor table knows food, drinks, pet food and fuel; cosmetics or cleaning
products get no value and silently dropped out of the sums before. `monthly_coverage` counts
confirmed lines with and without a value; `uncovered_items` gives a few examples. Both are loaded
for 12 months and sliced client-side like the other monthly figures, so switching the range does
not refetch.

## 026 – No mock in production, circuit breaker for free-tier quotas

**No fake analyses.** The mock provider loads only with `ENVIRONMENT=test` (E2E/CI); anywhere else
it is ignored with an error. A demo either runs a real analysis or says the quota is used up.

**Circuit breaker.** The providers' free-tier numbers are not reliable (Google no longer pins them
on its docs page, third-party sources disagree), so no limit is hard-coded. Instead the providers'
own signals decide: Gemini's 429 body naming a `PerDay` quota (resets midnight Pacific), Groq's
`retry-after` above 60 s, and Groq's `x-ratelimit-remaining-requests: 0` after a successful call.
The edge function stores `ai_provider_state.exhausted_until` and skips that provider until then, so
a used-up quota is not hammered; if every provider is out, the user is told when it works again
(`quota` failure) and no per-user quota is consumed. A 429 on the free tier costs nothing, so no
safety margin below 100 % is needed. Output is capped (`MAX_OUTPUT_TOKENS` = 4096).

**Measured free-tier limits (consoles, 2026-11-11).** Gemini 3.6 and 3.8 Flash: 5 requests/min,
250K tokens/min, **20 requests/day each** (per model). Groq `qwen/qwen3.8-27b`: 30 requests/min,
1K requests/day, **8K tokens/min, 200K tokens/day**. The binding limits are Gemini's 20/day and
Groq's tokens, not its request count; a receipt costs a few thousand tokens, so the output cap
must stay well below Groq's 8K per minute.

**Not done.** Token usage is not logged or counted, and `profiles.daily_ai_quota` is a
per-user guard, not a derived number: 5 per day (was 20), because the measured free tiers allow
roughly 50–80 analyses per day in total. Gemini sends no remaining-quota header (as far as
known), so its exhaustion is only noticed on the first 429.

## 036 – Security review: photo paths stay in the owner's folder, demo credentials are locked

**Someone else's photo.** The client sets `receipts.file_path` on insert and `process-receipt`
downloads it with the service role, which ignores Storage policies. A user could point a receipt at
another user's photo and get its line items. Now a check constraint requires
`<user_id>/<file name>` (no subfolders, no `.`/`..`), and the function checks the same with
`isOwnFile` before downloading – the database for every writer, the function in case a row ever
gets past it.

**Demo lock.** The demo password is in the frontend bundle, so any visitor could change it (or the
email) and lock everyone else out. `secure_password_change` does not help: a fresh sign-in counts as
"recent". A `before update` trigger on `auth.users` rejects password, email and phone changes for
accounts with `app_metadata.demo = true`; app_metadata is admin-only. An admin changes the password
by clearing the flag in the same update. Auth answers the blocked request with a generic 500; the
app has no password form, so no nicer message is needed.

## 037 – Analysis on the page, not in a dialog; photo viewer

Supersedes the dialog of 023/025. The flow had three screens for one result: an upload dialog,
the analysis dialog with its drawn receipt, then the review page with the same lines again – and
to compare the lines with the photo the user had to open it in a new tab.

- **One page.** `ReviewPage` shows the analysis where the lines will appear (`LiveAnalysis`: status,
  five steps, placeholder rows); when the last step has been seen (`REVEAL_MS`) the real, editable
  lines replace it with one rise animation and the verdict ("Fertig! …") above them. The first line
  that needs a look is already open. The photo sits beside it the whole time (scan line while the
  receipt is read), so lines and photo can be compared without leaving the page. The drawn receipt
  (`ReceiptPaper`) and its print/count-up pacing are gone; `usePacedStep` stays so fast server
  steps remain visible.
- **Upload dialog is small and short-lived.** It shows the photo going up and fades out over the
  receipt page (`handingOver` → `endHandOver` in a layout effect of the page, fallback timeout), it
  does not repeat the analysis. The local preview URL is bound to the receipt id and stands in for
  the stored photo until its signed URL has loaded.
- **Progress bars never move backwards.** `ProgressFill` starts at its mounted value instead of 0;
  before, every remount (dialog hand-over) slid the bar back and forward again.
- **Photo viewer.** The whole photo is a button ("Foto groß anzeigen"); the viewer fits the photo
  to the screen, click/buttons/+/− zoom (100/200/300 %) around the clicked spot, drag or arrow keys
  move, Escape closes, "In neuem Tab öffnen" stays as a secondary action.
- Title and step hint animate only on change, not on mount. A failure fills the red line fully.

## 038 – Data basis page: scope note, capture dates, filterable factor list

- The page states up front that coverage is food and petrol/diesel only (no electricity, heating,
  clothing, travel).
- Each source shows "Erfasst am": the day its values were taken over by migration (ifeu and BAFU
  2026-11-07, Nos Gestes Climat 2026-11-09). These are hard-coded in `factors-logic.ts` because
  the values are never refreshed; it is deliberately not called "retrieved" since nothing is
  re-fetched. Add a date when a new source is migrated.
- The factor list has search, group and source chips (AND across criteria) and sorting (group,
  name, value). Value sorting compares raw numbers, so per-piece factors (eggs, ready meals) are
  not normalised to kg.

## 039 – "Über dieses Projekt": public page for readers of the portfolio

- `/ueber` is outside `RequireAuth` and linked from the footer, not the main navigation: it is for
  people looking at the project (recruiters), not for app users.
- Written in the first person and German like the rest of the app. Every decision card has a
  "Grenze" (what it cost), the app's gaps are listed, and the AI accuracy is named as not measured
  yet (decision 034) instead of showing numbers.
- The pipeline diagram is HTML plus one decorative SVG, not an image: it follows the theme and the
  text is real text. Desktop: six nodes on a 1000 x 740 canvas in four zones (app, AI, code, app)
  joined by animated dashed links with a moving dot, the AI/code boundary as the elbow link;
  Postgres as a bar underneath. Phone: the same nodes stacked, with animated connectors and zone
  labels in between. Motion is off with `prefers-reduced-motion`. An earlier six-column version
  was too cramped, a plain card stack too flat.
- Author line (name, julianorth.de) in the header. `ScrollRestoration` in the root layout: a new
  page starts at the top, back/forward restores the old position (e2e: `navigation.spec.ts`).
- Test counts are rounded ("400+", "~100") so the page does not go stale with every new test.

## 040 – Receipt list grouped by month

- Finished receipts are grouped by month of purchase (`grouping.ts`, pure and tested): newest
  month first, newest receipt first within a month. A receipt without a purchase date counts for
  its upload month. Month is the right unit because the dashboard, the goal and the trend are
  monthly too; days would give one-item groups, years one huge group.
- Each month is a disclosure with its receipt count and the CO₂e sum of the receipts that are
  already calculated. The current and the previous month start open, older months folded, so the
  list stays about two screens long after a year. A list of up to 8 receipts is shown completely.
- "In Arbeit" stays a separate block above: a receipt being analysed is not a month yet.
- Limit: the open/closed state is per visit, not remembered; there is no "expand all".

## 041 – Landing page at `/` for visitors

- `/` is no longer behind `RequireAuth`: `HomePage` shows the landing page to visitors and the
  dashboard (lazy, it pulls in Recharts) to signed-in users. Every other app route still redirects
  to `/login`, so the redirect test now uses `/receipts`. Visitors get an "Anmelden" button in the
  header (not on `/login` itself).
- Content: the question as headline, an illustrated example receipt with the real demo factors
  (4,6 + 2,8 + 2,28 + 0,4 = 10,08 kg), three steps, three views of the app, small features, an
  honest box with the limits (food and fuel only, averages, accuracy not measured, free-tier data
  use) and a closing call to action. The demo button only renders when demo credentials are set.
- The three pictures are real screenshots of the demo (`public/landing/*-light|dark.jpg`, 1280 x 800,
  following the theme). `MediaFrame` takes `video` / `videoDark` per view, so a screen recording
  replaces a picture by adding one path in `LandingPage.tsx` (the picture stays as the poster).
- The screenshots are a snapshot of the UI and have to be retaken when it changes noticeably.

## 042 – Admin page: anonymous aggregates, the demo account counts

- **What it is for:** seeing how the app is used and where it breaks, across all users. It answers
  operating questions (are analyses failing, which provider answers, does anyone upload after
  signing up), not "what does user X do".
- **Anonymous by construction.** One function, `public.admin_dashboard(days)`, returns aggregates
  as JSON: no user id, e-mail, IP address, name or receipt content (a pgTAP test fails if a UUID or
  an `@` appears in the result). Cells that describe a _group of people_ (signup cohorts, receipts
  per account) are left out below 5 (`min_group_size`); counts of events (receipts per day, errors)
  are shown as they are. There are no per-person views and no activity log of our own.
- **Access.** `private.admins` (no grants, RLS on, nothing in the API can touch it) plus a
  `SECURITY DEFINER` check inside the function. There is deliberately no "or is admin" branch in
  any RLS policy: one function is a smaller thing to get right than one exception per table. The
  page shows the not-found page to everyone else, so it does not announce itself.
- **The demo counts, as its own series.** Its credentials are public and it is shared, so what is
  measurable is _how many sign-ins_, from `auth.audit_log_entries` (this survives the demo reset;
  the demo's receipts and AI usage do not). Its seeded receipts (a "photo" without a file) are
  filtered out everywhere; a real upload by a visitor counts. Demo visitors are never linked to a
  later account, on purpose: the page only shows "new accounts per 100 demo logins" as a rough
  indicator.
- **Sources:** profiles, receipts, line items, `ai_usage`, `ai_provider_state`, category mappings
  and the auth log, all read inside the function. Only counts leave it. Days are in Europe/Berlin
  (`ai_usage.usage_date` uses the database date, so one hour a day can differ).
- **Limits.** No processing duration (a receipt's `updated_at` moves with later edits), no
  retention curves, no history older than the auth log keeps. The auth log itself holds e-mail
  addresses and IPs (Supabase's, not ours); the function reads only counts from it.
- The privacy page names the analysis. Seed: the local demo user now carries `demo: true` like
  production, which the function needs to tell it apart.

## 043 – About page redesign: five steps, calm surfaces, decisions as an accordion

- **Diagram.** Replaces the animated six-node canvas of decision 039 (it read like every other
  AI-generated flow diagram and was too technical for a lay reader). Now five steps in plain
  language in two zones, "the AI may suggest" (hatched, dashed border) and "only code calculates"
  (lime): the zone encodes the trust boundary, not a colour per component. Every card ends in a
  receipt slip that shows the same example line (tomatoes) changing step by step. The numbers in
  it are illustrative and the page says so. No animation, no database/Zod/Edge Function jargon
  (those stay in the decisions section and the README).
- **Equal-height cards** via grid rows (`auto auto 1fr auto`), so the slips line up at the bottom
  whatever the text length. Below `lg` the steps stack and the arrows point down.
- **Decisions** are `<details name="decision">`: exclusive, first one open, no JavaScript. Each
  has a one-line summary; "what / why / limit" sit in three short blocks, the limit in the
  warning colour. This keeps the full text (it is the point of the page) without a wall of text.
- **Surfaces** (lime gradient with plus marks and contour rings, hatch, torn receipt edge) are
  three `@utility` classes in `index.css`; the lime stays lime in dark mode, so its text colour is
  fixed. Backgrounds are SVG data URIs, so no extra requests.
- Jump links at the top are plain `#anchors` with `scroll-mt-24` for the sticky header.

## 044 – Contact address is revealed on click

The Impressum needs a reachable e-mail address, but a public page and a public repo are harvested
for addresses. `legal-config.ts` stores user and domain separately, and the page joins them only
after a click on "E-Mail-Adresse anzeigen", so neither the bundle nor the rendered page contains
the address or a `mailto:` link beforehand. Trade-offs: one extra click, and a crawler that runs
JavaScript and clicks buttons still gets it. Do not write the address in one piece anywhere in the
repo.

No postal address is published (the operator's choice for a private, non-commercial project), so
the Impressum heading no longer cites § 5 DDG. Revisit this if the project becomes commercial.

## 045 – Privacy text checked against code and provider terms

The earlier text said both AI providers may use uploads to improve their models. Google's terms
(effective 2026-03-23) apply the paid-service data rules to users in the EEA, and Groq's data page
says inputs are not retained by default (up to 30 days for reliability or abuse). The notices on
the privacy, upload, landing and README pages follow that. The JSON export does not contain
photos, learned mappings or usage counters; the privacy and account pages now say so and offer
them on request.

## 046 – Compact phone layout

- Below `sm`, secondary content folds (dashboard cards, factor groups, limits on "Über") and decorative
  or repeated blocks are hidden (upload illustration, processing steps, header AI quota, which the
  account page shows too). The data page link is an info icon with a screen-reader label.
- Folding uses `useIsPhone` instead of CSS alone, so larger screens get no button that does nothing.

## 047 – Admin page starts with the single uploads

- The operator needs to see whether uploads work, with which AI and how many lines came out; the
  aggregates alone did not answer that. `admin_recent_receipts()` returns one row per upload without
  any id, merchant, file name or content, behind the same admin check. This narrows the
  "aggregates only" promise of 042; the privacy page says so.
- The aggregated figures stay, folded under "Weitere Statistiken".

## 048 – A price is never an amount

- On "unit price x count" lines the model stored the line total as litres or kilograms. The prompt
  now explains the columns, and `resolveAmount` drops a kg/l amount that equals the line price.
- Cost: a real weight at exactly 1.00 per kg or litre is dropped too and has to be entered in the
  review. A visible gap is preferred over a wrong CO₂e value.

## 049 – Auth mails bring their own dark theme

- The templates declared `color-scheme: light dark` without dark colors. Apple Mail then darkened
  only the white card and left the grey text on it, which was barely readable.
- Both templates now override page, card and text colors under `prefers-color-scheme: dark`.
  Clients that ignore the media query keep the light inline styles.

## 050 – No manual chunk for the chart library

- The `charts` group held recharts but not the packages it depends on. Those landed in the dashboard
  chunk, the two imported each other, and the production dashboard crashed with
  "E is not a function". The dev server does not bundle, so neither tests nor E2E saw it.
- The group is gone; recharts ships with the lazy dashboard chunk. Check chunking changes with
  `npm run build && npx vite preview`.

## 051 – A general failure beats a wrong one

- A pharmacy receipt failed as "cut off": the fallback model returned no items and claimed the
  photo was cropped. An empty result is no longer explained by `cut_off`.
- New code `non_food` for receipts with nothing to calculate; the prompt asks for their lines
  anyway, which then open in the review with the "no food" note.
- Deploy order: `supabase db push` before the function, or the new code violates the constraint.
- The admin page polls (uploads every 10 s, figures every minute); it showed old results before.

## 053 – The demo account is read-only

- Its password ships in the bundle, so every visitor could upload files, change the display name or
  delete the sample data through the API; disabled buttons did not help, and the nightly reset
  kept files and the name.
- Restrictive RLS policies (tables and Storage), a check in the two SECURITY DEFINER functions and
  in `process-receipt` enforce it; `delete-account` already refused it.
- The UI keeps the buttons and answers them with a dialog that leads to the login. The data export
  is disabled. Signing out of the demo is local, so it does not end other visitors' sessions.
- Price: visitors can no longer try an upload without an account (changes 032).
- Not covered: Auth endpoints (a visitor can still sign everyone out or enrol an MFA factor;
  disable TOTP in the dashboard).
