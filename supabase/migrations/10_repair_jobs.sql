-- Walk-in repair jobs: device, repair types, charges, parts (cost and sale price), payment and profit.
-- Depends on 03_erp_schema.sql (repairs, repair_parts, repair_status_history).
begin;

alter table public.repairs rename column repair_cost to service_charge;
alter table public.repairs rename column advance_paid to amount_paid;

alter table public.repairs
  add column device_category text not null default 'iphone'
    check (device_category in ('iphone', 'android', 'other')),
  add column repair_types text[] not null default '{}',
  add column discount numeric(10,2) not null default 0 check (discount >= 0),
  add column payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'partial', 'paid')),
  add column payment_method text not null default ''
    check (payment_method in ('', 'cash', 'esewa', 'khalti', 'fonepay', 'bank_transfer', 'card')),
  add column updated_at timestamptz not null default now();

alter table public.repairs
  add constraint repairs_service_charge_check check (service_charge >= 0),
  add constraint repairs_amount_paid_check check (amount_paid >= 0);

alter table public.repair_parts
  add column sell_price numeric(10,2) not null default 0 check (sell_price >= 0),
  add constraint repair_parts_quantity_check check (quantity > 0),
  add constraint repair_parts_unit_cost_check check (unit_cost >= 0);

create index if not exists repairs_date_received_idx on public.repairs (date_received desc);
create index if not exists repairs_payment_status_idx on public.repairs (payment_status);

-- Saves a repair and replaces its parts in one transaction. Returns the repair id.
create or replace function public.save_repair(p_id uuid, p_repair jsonb, p_parts jsonb)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_id is null then
    insert into public.repairs (
      customer_name, phone, device_category, device_brand, device_model, imei,
      repair_types, problem_description, status, service_charge, discount,
      amount_paid, payment_status, payment_method, date_received, delivery_date,
      technician_name, notes
    ) values (
      p_repair->>'customer_name', p_repair->>'phone', p_repair->>'device_category',
      coalesce(p_repair->>'device_brand', ''), p_repair->>'device_model', coalesce(p_repair->>'imei', ''),
      array(select jsonb_array_elements_text(p_repair->'repair_types')),
      coalesce(p_repair->>'problem_description', ''), p_repair->>'status',
      (p_repair->>'service_charge')::numeric, (p_repair->>'discount')::numeric,
      (p_repair->>'amount_paid')::numeric, p_repair->>'payment_status',
      coalesce(p_repair->>'payment_method', ''), (p_repair->>'date_received')::timestamptz,
      nullif(p_repair->>'delivery_date', '')::timestamptz,
      coalesce(p_repair->>'technician_name', ''), coalesce(p_repair->>'notes', '')
    ) returning id into v_id;
  else
    update public.repairs set
      customer_name = p_repair->>'customer_name',
      phone = p_repair->>'phone',
      device_category = p_repair->>'device_category',
      device_brand = coalesce(p_repair->>'device_brand', ''),
      device_model = p_repair->>'device_model',
      imei = coalesce(p_repair->>'imei', ''),
      repair_types = array(select jsonb_array_elements_text(p_repair->'repair_types')),
      problem_description = coalesce(p_repair->>'problem_description', ''),
      status = p_repair->>'status',
      service_charge = (p_repair->>'service_charge')::numeric,
      discount = (p_repair->>'discount')::numeric,
      amount_paid = (p_repair->>'amount_paid')::numeric,
      payment_status = p_repair->>'payment_status',
      payment_method = coalesce(p_repair->>'payment_method', ''),
      date_received = (p_repair->>'date_received')::timestamptz,
      delivery_date = nullif(p_repair->>'delivery_date', '')::timestamptz,
      technician_name = coalesce(p_repair->>'technician_name', ''),
      notes = coalesce(p_repair->>'notes', ''),
      updated_at = now()
    where id = p_id
    returning id into v_id;
    if v_id is null then
      raise exception 'Repair not found' using errcode = 'P0002';
    end if;
    delete from public.repair_parts where repair_id = v_id;
  end if;

  insert into public.repair_parts (repair_id, part_name, quantity, unit_cost, sell_price)
  select v_id, part->>'part_name', (part->>'quantity')::int,
         (part->>'unit_cost')::numeric, (part->>'sell_price')::numeric
  from jsonb_array_elements(coalesce(p_parts, '[]'::jsonb)) as part;

  return v_id;
end;
$$;

revoke all on function public.save_repair(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.save_repair(uuid, jsonb, jsonb) to authenticated, service_role;

-- The repair triggers from migration 03 use unqualified table names; pin their schema so they
-- also work when called from save_repair, which runs with an empty search_path.
alter function public.record_repair_status_history() set search_path = public;
alter function public.record_repair_status_change() set search_path = public;
alter function public.record_repair_part_stock() set search_path = public;

commit;
