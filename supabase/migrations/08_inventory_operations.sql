-- Inventory operations and checkout use database-side values and atomic stock checks.
begin;

create or replace function public.adjust_stock(p_product_id uuid, p_quantity_change int, p_note text default '')
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_manage_storefront() then
    raise exception 'Inventory management requires an active administrator or manager' using errcode = '42501';
  end if;
  if p_quantity_change is null or p_quantity_change = 0 or length(coalesce(p_note, '')) > 240 then
    raise exception 'Invalid adjustment';
  end if;
  update public.products set stock = stock + p_quantity_change
  where id = p_product_id and stock::bigint + p_quantity_change between 0 and 2147483647;
  if not found then raise exception 'Adjustment exceeds available stock or product is missing'; end if;
  insert into public.inventory_movements (product_id, change_type, quantity_change, reference_table, note, created_by)
    values (p_product_id, 'adjustment', p_quantity_change, 'manual', coalesce(p_note, ''), auth.uid());
end;
$$;
revoke all on function public.adjust_stock(uuid, int, text) from public, anon;
grant execute on function public.adjust_stock(uuid, int, text) to authenticated;

create or replace function public.place_order(
  p_customer_name text, p_phone text, p_address text, p_delivery_method text,
  p_payment_method text, p_items jsonb
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_order_id uuid;
  v_line record;
  v_product record;
  v_total numeric := 0;
  v_lines jsonb := '[]'::jsonb;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' then raise exception 'Invalid order items'; end if;
  if jsonb_array_length(p_items) not between 1 and 100 then raise exception 'Invalid order items'; end if;
  if exists (
    select 1 from jsonb_array_elements(p_items) as line(item)
    where jsonb_typeof(item) <> 'object'
      or coalesce(item->>'product_id', '') !~ '^[[:xdigit:]]{8}-[[:xdigit:]]{4}-[[:xdigit:]]{4}-[[:xdigit:]]{4}-[[:xdigit:]]{12}$'
      or coalesce(item->>'quantity', '') !~ '^[1-9][0-9]{0,2}$'
  ) then raise exception 'Invalid order item'; end if;

  for v_line in
    select (item->>'product_id')::uuid as id, sum((item->>'quantity')::int)::int as quantity
    from jsonb_array_elements(p_items) as line(item)
    group by 1 order by 1
  loop
    select id, name, price, stock, active into v_product
      from public.products where id = v_line.id for update;
    if not found or not v_product.active or v_product.stock < v_line.quantity then
      raise exception 'Requested product or quantity is unavailable';
    end if;
    v_total := v_total + v_product.price * v_line.quantity;
    v_lines := v_lines || jsonb_build_array(jsonb_build_object(
      'id', v_product.id, 'name', v_product.name, 'price', v_product.price, 'quantity', v_line.quantity
    ));
  end loop;

  insert into public.orders (customer_name, phone, address, delivery_method, payment_method, total)
    values (p_customer_name, p_phone, p_address, p_delivery_method, p_payment_method, v_total)
    returning id into v_order_id;
  for v_line in select * from jsonb_to_recordset(v_lines) as line(id uuid, name text, price numeric, quantity int)
  loop
    update public.products set stock = stock - v_line.quantity where id = v_line.id;
    insert into public.order_items (order_id, product_id, product_name, quantity, price)
      values (v_order_id, v_line.id, v_line.name, v_line.quantity, v_line.price);
    insert into public.inventory_movements (product_id, change_type, quantity_change, reference_table, reference_id, note, created_by)
      values (v_line.id, 'sale', -v_line.quantity, 'order_items', v_order_id, 'Online storefront order', auth.uid());
  end loop;
  return v_order_id;
end;
$$;
revoke all on function public.place_order(text,text,text,text,text,jsonb) from public;
grant execute on function public.place_order(text,text,text,text,text,jsonb) to anon, authenticated;

-- The one-time supplier setup can activate untouched imported drafts only.
create function public.initialize_reseller_inventory(p_rows jsonb)
returns integer language plpgsql security invoker set search_path = '' as $$
declare v_count integer;
begin
  if p_rows is null or jsonb_typeof(p_rows) <> 'array' then raise exception 'Invalid reseller rows'; end if;
  if jsonb_array_length(p_rows) not between 1 and 100 then raise exception 'Invalid reseller batch size'; end if;
  if exists (
    select id from jsonb_to_recordset(p_rows) as batch(id uuid, slug text, price numeric)
    group by id having count(*) > 1
  ) then raise exception 'Duplicate product in reseller batch'; end if;
  with changed as (
    update public.products as product set price = batch.price, stock = 2, active = true
    from jsonb_to_recordset(p_rows) as batch(id uuid, slug text, price numeric)
    where product.id = batch.id and product.slug = batch.slug
      and product.slug like 'draft-%' and not product.active and product.price = 0 and product.stock = 0
      and batch.price between 0.01 and 99999999.99
    returning product.id
  ), recorded as (
    insert into public.inventory_movements (product_id, change_type, quantity_change, reference_table, note)
      select id, 'initial', 2, 'products', 'Oliz reseller opening stock' from changed returning 1
  )
  select count(*) into v_count from recorded;
  return v_count;
end;
$$;
revoke all on function public.initialize_reseller_inventory(jsonb) from public, anon, authenticated;
grant execute on function public.initialize_reseller_inventory(jsonb) to service_role;
commit;
