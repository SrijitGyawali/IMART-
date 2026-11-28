-- Booking requests are separate from jobs that the repair desk has received.
begin;

create table public.repair_bookings (
  id uuid primary key default gen_random_uuid(),
  booking_number bigint generated always as identity unique not null,
  request_token uuid unique not null,
  customer_name text not null check (char_length(customer_name) between 2 and 100),
  phone text not null check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  device text not null check (char_length(device) between 2 and 100),
  issue text not null check (char_length(issue) between 5 and 800),
  preferred_date date not null,
  preferred_window text not null check (preferred_window in ('morning','afternoon','flexible')),
  status text not null default 'new' check (status in ('new','confirmed','closed')),
  created_at timestamptz not null default now()
);
create index repair_bookings_recent_phone_idx on public.repair_bookings (phone, created_at);

create table public.store_notifications (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('order','repair')),
  subject_id uuid not null,
  reference bigint not null,
  read_at timestamptz,
  whatsapp_state text not null default 'queued' check (whatsapp_state in ('queued','sending','accepted','failed','uncertain')),
  whatsapp_attempted_at timestamptz,
  whatsapp_message_id text,
  created_at timestamptz not null default now(),
  unique (kind, subject_id)
);
create index store_notifications_recent_idx on public.store_notifications (created_at desc, id);
create index store_notifications_unread_idx on public.store_notifications (id) where read_at is null;

alter table public.repair_bookings enable row level security;
alter table public.store_notifications enable row level security;
revoke all on public.repair_bookings, public.store_notifications from public, anon, authenticated;
grant select on public.repair_bookings, public.store_notifications to authenticated;
grant update (status) on public.repair_bookings to authenticated;
grant update (read_at) on public.store_notifications to authenticated;
grant select, update on public.store_notifications to service_role;
create policy "staff read repair bookings" on public.repair_bookings for select to authenticated
  using ((select public.can_manage_storefront()));
create policy "staff update repair booking status" on public.repair_bookings for update to authenticated
  using ((select public.can_manage_storefront())) with check ((select public.can_manage_storefront()));
create policy "staff read notifications" on public.store_notifications for select to authenticated
  using ((select public.can_manage_storefront()));
create policy "staff update notification read status" on public.store_notifications for update to authenticated
  using ((select public.can_manage_storefront())) with check ((select public.can_manage_storefront()));

create function public.notify_new_order() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.store_notifications (kind, subject_id, reference) values ('order', new.id, new.order_number);
  return new;
end;
$$;
revoke all on function public.notify_new_order() from public, anon, authenticated;
create trigger notify_new_order after insert on public.orders for each row execute function public.notify_new_order();

create function public.book_repair(
  p_request_token uuid, p_customer_name text, p_phone text, p_device text,
  p_issue text, p_preferred_date date, p_preferred_window text
) returns table (id uuid, booking_number bigint)
language plpgsql security definer set search_path = '' as $$
declare
  booking public.repair_bookings%rowtype;
begin
  if p_phone is null or p_phone !~ '^\+[1-9][0-9]{7,14}$' or p_request_token is null then
    raise exception 'Invalid repair request' using errcode = '22023';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_phone, 17391));
  select existing.* into booking from public.repair_bookings existing where existing.request_token = p_request_token;
  if found then
    if booking.phone <> p_phone then raise exception 'Invalid repair request' using errcode = '22023'; end if;
    return query select booking.id, booking.booking_number;
    return;
  end if;

  if p_preferred_date is null or p_preferred_date < (now() at time zone 'Asia/Kathmandu')::date then
    raise exception 'Choose today or a future date' using errcode = '22023';
  end if;
  if (select count(*) from public.repair_bookings existing
      where existing.phone = p_phone and existing.created_at > now() - interval '1 hour') >= 3 then
    raise exception 'Too many repair requests for this number' using errcode = 'P4290';
  end if;

  insert into public.repair_bookings (request_token, customer_name, phone, device, issue, preferred_date, preferred_window)
    values (p_request_token, p_customer_name, p_phone, p_device, p_issue, p_preferred_date, p_preferred_window)
    returning * into booking;
  insert into public.store_notifications (kind, subject_id, reference) values ('repair', booking.id, booking.booking_number);
  return query select booking.id, booking.booking_number;
end;
$$;
revoke all on function public.book_repair(uuid,text,text,text,text,date,text) from public, anon, authenticated;
grant execute on function public.book_repair(uuid,text,text,text,text,date,text) to service_role;

commit;
