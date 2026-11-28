-- Requires migrations 01 through 06. No storefront content is seeded.
begin;

-- Authorization depends on protected role assignments.
create function public.is_storefront_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff_profiles
    where id = (select auth.uid()) and active and role = 'admin'
  );
$$;

create function public.can_manage_storefront()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff_profiles
    where id = (select auth.uid()) and active and role in ('admin', 'manager')
  );
$$;

revoke all on function public.is_storefront_admin() from public, anon;
revoke all on function public.can_manage_storefront() from public, anon;
grant execute on function public.is_storefront_admin() to authenticated;
grant execute on function public.can_manage_storefront() to authenticated;

drop policy "admin all staff_profiles" on public.staff_profiles;
create policy "staff read own profile" on public.staff_profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "active admins manage staff profiles" on public.staff_profiles
  for all to authenticated using ((select public.is_storefront_admin()))
  with check ((select public.is_storefront_admin()));

create function public.is_storefront_url(value text, image boolean)
returns boolean
language sql immutable
set search_path = ''
as $$
  select length(value) between 1 and 2048
     and value !~ '[[:space:]<>]'
     and position(chr(92) in value) = 0
     and (value ~ '^/([^/]|$)' or value ~* '^https://[^/?#@]+([/?#]|$)')
     and (not image or split_part(split_part(value, '?', 1), '#', 1) !~* '[.]svgz?$');
$$;

alter table public.categories
  add column parent_id uuid references public.categories(id) on delete restrict,
  add column image_url text check (public.is_storefront_url(image_url, true)),
  add column sort_order integer not null default 0 check (sort_order between 0 and 10000);

create index categories_parent_order_idx on public.categories (parent_id, sort_order, name);

create function public.prevent_category_cycle()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.parent_id is null then
    return new;
  end if;
  -- Serialize parent assignments to prevent concurrent cross-linking.
  perform pg_advisory_xact_lock(914662007);
  if exists (
    with recursive ancestors(id, parent_id) as (
      select id, parent_id from public.categories where id = new.parent_id
      union
      select category.id, category.parent_id
      from public.categories as category
      join ancestors on category.id = ancestors.parent_id
    )
    select 1 from ancestors where id = new.id
  ) or new.parent_id = new.id then
    raise exception 'Category hierarchy cannot contain a cycle' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger prevent_category_cycle before insert or update of parent_id
  on public.categories for each row execute function public.prevent_category_cycle();

drop policy "admin all categories" on public.categories;
create policy "storefront staff manage categories" on public.categories
  for all to authenticated using ((select public.can_manage_storefront()))
  with check ((select public.can_manage_storefront()));

alter table public.products
  drop constraint products_category_id_fkey,
  add constraint products_category_id_fkey foreign key (category_id) references public.categories(id) on delete restrict,
  add column compare_at_price numeric(10,2)
    check (compare_at_price is null or (compare_at_price <> 'NaN'::numeric and compare_at_price > 0 and compare_at_price > price)),
  add column specifications jsonb not null default '{}'::jsonb
    check (jsonb_typeof(specifications) = 'object' and octet_length(specifications::text) <= 12000),
  add column on_sale boolean generated always as (coalesce(compare_at_price > price, false)) stored;

create index storefront_active_sale_idx on public.products (price, id) where active and on_sale;

-- The POS and returns still update stock as the signed-in cashier. Protect
-- only the merchandising fields so those existing writes continue to work.
create function public.protect_storefront_product_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  merchandising_changed boolean;
begin
  if tg_op = 'INSERT' then
    merchandising_changed := new.compare_at_price is not null
      or new.specifications is distinct from '{}'::jsonb;
  else
    merchandising_changed := new.compare_at_price is distinct from old.compare_at_price
      or new.specifications is distinct from old.specifications;
  end if;
  if merchandising_changed and auth.role() = 'authenticated'
     and not public.can_manage_storefront() then
    raise exception 'Storefront product fields require an active administrator or manager'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger protect_storefront_product_fields
  before insert or update of compare_at_price, specifications on public.products
  for each row execute function public.protect_storefront_product_fields();

create type public.storefront_content_kind as enum ('banner', 'article', 'location', 'faq', 'page', 'review');

create function public.is_storefront_metadata(content_kind public.storefront_content_kind, value jsonb)
returns boolean
language plpgsql immutable
set search_path = ''
as $$
declare
  item record;
begin
  if jsonb_typeof(value) <> 'object' or octet_length(value::text) > 7000 then
    return false;
  end if;
  for item in select * from jsonb_each(value) loop
    if content_kind = 'review' and item.key = 'rating' then
      if jsonb_typeof(item.value) <> 'number' or item.value not in ('1'::jsonb, '2'::jsonb, '3'::jsonb, '4'::jsonb, '5'::jsonb) then
        return false;
      end if;
    elsif (content_kind = 'banner' and item.key in ('eyebrow', 'placement'))
       or (content_kind = 'article' and item.key = 'author')
       or (content_kind = 'location' and item.key in ('address', 'hours', 'phone')) then
      if jsonb_typeof(item.value) <> 'string' or length(item.value #>> '{}') > 500 then
        return false;
      end if;
    else
      return false;
    end if;
  end loop;
  return true;
end;
$$;

create table public.storefront_content (
  id uuid primary key default gen_random_uuid(),
  kind public.storefront_content_kind not null,
  slug text not null check (length(slug) <= 100 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (length(btrim(title)) between 1 and 160),
  summary text not null default '' check (length(summary) <= 1000),
  body text not null default '' check (length(body) <= 30000),
  image_url text check (public.is_storefront_url(image_url, true)),
  link_url text check (public.is_storefront_url(link_url, false)),
  sort_order integer not null default 0 check (sort_order between 0 and 10000),
  published boolean not null default false,
  metadata jsonb not null default '{}'::jsonb check (public.is_storefront_metadata(kind, metadata)),
  product_id uuid references public.products(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (kind, slug)
);

create index storefront_content_published_idx
  on public.storefront_content (kind, sort_order, slug) where published;
create index storefront_content_product_idx
  on public.storefront_content (product_id) where product_id is not null;

create function public.touch_storefront_content()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger touch_storefront_content before update on public.storefront_content
  for each row execute function public.touch_storefront_content();

alter table public.storefront_content enable row level security;
revoke all on public.storefront_content from public, anon, authenticated;
grant select on public.storefront_content to anon, authenticated;
grant insert, update, delete on public.storefront_content to authenticated;

create policy "public read published storefront content" on public.storefront_content
  for select to anon, authenticated using (published);
create policy "storefront staff manage content" on public.storefront_content
  for all to authenticated using ((select public.can_manage_storefront()))
  with check ((select public.can_manage_storefront()));

commit;
