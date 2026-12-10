# Supabase migrations

Run these once, in order, in the Supabase SQL Editor. Each file says at the
top what it depends on. They are not run automatically — Supabase has no
migration runner wired up yet, so this is manual for now.

| # | File | What it adds |
|---|---|---|
| 1 | `01_schema.sql` | Core storefront: categories, products, orders, order_items, `place_order()` RPC |
| 2 | `02_newsletter.sql` | `newsletter_subscribers` table |
| 3 | `03_erp_schema.sql` | Brands, suppliers, customers, staff roles, sales/repairs/purchases/expenses schema, inventory audit log |
| 4 | `04_pos.sql` | `sale_items.cost_price` + the `create_sale()` RPC used by the POS |
| 5 | `05_fix_order_stock.sql` | Makes storefront checkout decrement stock and block overselling (POS already did this from file 4) |
| 6 | `06_variants_brands.sql` | `products.product_group_id` for colour/storage variants, extra brands + Speakers category, public read access to `brands` for the storefront brand filter |
| 7 | `07_storefront.sql` | Storefront content, category hierarchy, product pricing and specifications, protected staff roles |
| 8 | `08_inventory_operations.sql` | Atomic stock adjustments, authoritative checkout price and stock, and audited reseller opening balances |
| 9 | `09_store_notifications.sql` | Repair requests, staff notification inbox, and durable events for new online orders |
| 10 | `10_repair_jobs.sql` | Walk-in repair records: device, repair types, repair charge, parts cost and sale price, payment status and method, `save_repair()` RPC |
| 11 | `11_repair_part_suppliers.sql` | Supplier for each repair part |
| 12 | `12_storefront_product_groups.sql` | `storefront_products` view: one card per product, with colour and storage variants grouped |
| 13 | `13_apple_categories.sql` | MacBook, iPad, Apple Watch, AirPods and Mac desktop categories |
| 14 | `14_phone_case_photos.sql` | Photos of a case on each iPhone colour (`products.phone_photos`) |

After running file 3, insert your admin user into `staff_profiles` — see the
comment at the bottom of that file for the exact statement (you need your
user's UID from Supabase → Authentication → Users).

After file 6, run `07_storefront.sql` as a single transaction in the SQL
Editor. It adds editable storefront content, category hierarchy and images,
and catalogue pricing and specifications. Existing products and categories
keep their data. Categories referenced by products or child categories must
be reassigned before they can be deleted.

Manage public content at `/admin/content` and categories at
`/admin/categories` using an active administrator or manager account.
Migration 07 preserves existing role assignments and restricts staff role
changes to active administrators. Existing users can read their own profile.
If provisioning the first administrator, use the SQL Editor as described
above. Only published content is visible on the storefront. No review or
other content records are installed by the migration.

Direct authenticated writes to compare-at prices and specifications require an
active administrator or manager. The earlier product policy still allows
authenticated access to legacy product fields because POS sales, returns, and
repair triggers update stock using the caller's permissions. Narrowing that
policy requires updating and testing those stock paths together.

For an existing store, check which migrations have already been applied before
running any script. The catalogue can read an older schema without variant
groups or the sale fields. Apply file 6 to enable product grouping and public
brand browsing, then apply file 7 to enable offers, specifications, content
publishing and role-checked product management. Verify that your staff account
has an active admin or manager profile before testing the editors.

The app explicitly selects public product fields for storefront responses.
The legacy products table still has its own grants and row policies. This
migration does not provide column-level privacy for direct database API calls.

Apply migration 09 before releasing the repair form. Repair requests create
an inbox entry in the same transaction as the booking. New online orders
create an entry through a trigger. Existing orders are excluded from the inbox
backfill so enabling this feature does not send historical alerts.
