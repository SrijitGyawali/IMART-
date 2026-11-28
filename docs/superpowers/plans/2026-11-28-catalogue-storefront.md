# Catalogue storefront implementation plan

> Execute with subagent-driven-development for the bounded backend and catalogue tasks; integrate and review the entire result before handoff.

**Goal:** Rebuild iMart around the observed Oliz catalogue-first shopping experience and supply the database/admin capabilities required by the public features.

**Architecture:** Retain Next App Router, Supabase, existing orders/stock/POS. Server components supply public-safe catalogue and published content. Interactive search, menus, filters, product selection and cart remain small client components. Additive migrations extend catalogue data and add editable merchandising content protected by RLS and server-side staff authorization.

**Constraints:** Preserve user data and existing purchase flow. No fabricated ratings, partnerships, finance approval or product data. Keep iMart name/contact. No new hosting platform. Do not push or apply unreviewed destructive database changes. Read installed Next docs. Preview and test locally.

## Task 1 — Content backend and administration
- [ ] Add migration 07 with storefront_content records for banner/article/location/faq/page/review, publication status, sorting, image and destination URLs, product reference and bounded metadata; extend categories with parent/image/order and products with compare_at_price/specifications. Create indexed, role-protected policies.
- [ ] Provide src/lib/storefront/content.ts public `getStoreContent(kind)` / `getStoreContentBySlug(kind,slug)` and types. Missing-table errors return empty content, other errors are surfaced/logged safely. Published-only queries.
- [ ] Provide authenticated admin CRUD for content and categories; validate IDs, safe destinations, kind, publication state, metadata, image URLs and text. No service-role access before authorization. Display migration-required failures honestly.
- [ ] Add meaningful validation tests and migration instructions. Do not modify unrelated commerce records or run privileged reads of customer data.

## Task 2 — Catalogue and detail parity
- [ ] Expand listing filters with price range and on-sale, preserve sorting/search/category/brand/availability and add bounded pagination. Public DTOs exclude costs, supplier IDs and barcodes.
- [ ] Product cards show truthful discounts and stock. Detail page retains real variant selection, adds structured specifications, published reviews, related products and contact links.
- [ ] Extend existing product editor/save validation for compare_at_price and specifications. Preserve existing fields and ensure older database rollout fails clearly for writes while existing browsing remains usable.
- [ ] Test filter parsing and sale validation; keep existing cart/checkout semantics intact.

## Task 3 — Storefront and public content surfaces
- [ ] Replace homepage with responsive promotional mosaic, quick links, categories, featured/new collections, service strip, original buying guides, brand strip and store visit module. Use existing catalogue imagery and editable content overrides.
- [ ] Replace shared navigation/footer with white/burgundy identity, search, keyboard-operable department menus, mobile navigation, cart and WhatsApp. Link only implemented destinations.
- [ ] Implement brand directory/filter links, sale listing, categories, guides/detail, locations, FAQ, about/contact and an illustrative EMI calculator with no unverified bank offers.
- [ ] Keep cart/checkout visually consistent via scoped tokens; retain business logic. No 3D imports on homepage. Update metadata/favicon identity as appropriate.

## Task 4 — Integration and verification
- [ ] Build, type-check and lint changed code; execute unit tests.
- [ ] Browser QA desktop/mobile, menus/search/filter/product/cart navigation and empty states; no real order submissions or messages.
- [ ] Review admin auth boundaries, migration policies and query field exposure. Record new migration rollout requirements accurately.
- [ ] Produce a local preview and a final report of completed behavior, tests and concrete deployment constraints.

## Integration results

The live Supabase catalogue served the homepage, product details and filtered catalogue after a compatibility fix for the absent `product_group_id` column. The sale page reports when the new schema is unavailable. The reference site's collection structure informed the design, while the public copy, identity, and products belong to iMart.

The browser checks covered department navigation, search suggestions and results, product details, the cart, and checkout rendering using an actual catalogue item. The test item was removed from the local cart. The 390px layout had no horizontal overflow and the expanded menu closed correctly. A 17-route HTTP smoke check and 13 focused unit tests passed. The final production preview also returned live search suggestions and redirected signed-out admin traffic to sign-in.

Next.js and its ESLint config were updated to 16.4.6. Zod was updated to 4.6.7. The production build, TypeScript validation, targeted lint, and `npm audit --omit=dev` passed. The local production preview is available at `http://127.0.0.1:3125/`.

After the owner provided dashboard access, migrations 06 and 07 were applied in order to the connected production Supabase project. A rollback test exercised an active administrator inserting two FAQ entries and confirmed that the anonymous role could read the published entry and could not read the draft. A follow-up query confirmed zero temporary entries, enabled content row security, and all four new product columns. The local production preview returned HTTP 200 for the homepage, brand directory and sale listing after migration. The sale listing had no active offers, and product search returned live catalogue records.
