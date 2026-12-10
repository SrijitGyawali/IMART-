-- Photos of a case on each iPhone colour, e.g. {"Burgundy": "https://..."}.
-- Every URL is also in products.images, so the gallery can jump to it.
alter table public.products
  add column if not exists phone_photos jsonb not null default '{}'::jsonb
  check (jsonb_typeof(phone_photos) = 'object');
