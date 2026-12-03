-- Record which supplier each repair part came from.
-- Depends on 10_repair_jobs.sql.
begin;

alter table public.repair_parts
  add column if not exists supplier_id uuid references public.suppliers(id) on delete set null;
create index if not exists repair_parts_supplier_idx on public.repair_parts (supplier_id);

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

  insert into public.repair_parts (repair_id, part_name, quantity, unit_cost, sell_price, supplier_id)
  select v_id, part->>'part_name', (part->>'quantity')::int,
         (part->>'unit_cost')::numeric, (part->>'sell_price')::numeric,
         nullif(part->>'supplier_id', '')::uuid
  from jsonb_array_elements(coalesce(p_parts, '[]'::jsonb)) as part;

  return v_id;
end;
$$;

commit;
