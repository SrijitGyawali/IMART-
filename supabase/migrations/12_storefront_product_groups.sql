-- One storefront card per product: colour and storage variants of the same
-- model (same product_group_id and model) collapse into a single row.
-- Depends on the products table with product_group_id.
begin;

create index if not exists products_group_model_idx on public.products (product_group_id, model) where active;

create or replace view public.storefront_products
with (security_invoker = true) as
select distinct on (coalesce(p.product_group_id, p.id), coalesce(p.model, ''))
  p.*,
  g.variant_count,
  g.variant_colours,
  g.variant_storages,
  g.min_price,
  g.max_price,
  g.search_text
from public.products p
cross join lateral (
  select
    count(*)::int as variant_count,
    coalesce(array_agg(distinct q.color) filter (where coalesce(q.color, '') <> ''), '{}') as variant_colours,
    coalesce(array_agg(distinct q.storage) filter (where coalesce(q.storage, '') <> ''), '{}') as variant_storages,
    min(q.price) as min_price,
    max(q.price) as max_price,
    string_agg(q.name || ' ' || coalesce(q.color, ''), ' ') as search_text
  from public.products q
  where q.active
    and (
      (p.product_group_id is null and q.id = p.id)
      or (q.product_group_id = p.product_group_id and coalesce(q.model, '') = coalesce(p.model, ''))
    )
) g
where p.active
order by coalesce(p.product_group_id, p.id), coalesce(p.model, ''),
  (p.stock > 0) desc, (cardinality(p.images) > 0) desc, p.price, p.created_at, p.id;

grant select on public.storefront_products to anon, authenticated, service_role;

commit;
