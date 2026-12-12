-- Categories for every Apple product family offered by the admin product form.
-- Slugs must match categorySlug in src/lib/apple-catalog.ts.
insert into public.categories (name, slug) values
  ('iPhone', 'iphone'),
  ('MacBook', 'macbook'),
  ('iPad', 'ipad'),
  ('Apple Watch', 'apple-watch'),
  ('AirPods', 'airpods'),
  ('iMac, Mac mini & Studio', 'mac-desktop')
on conflict (slug) do nothing;
