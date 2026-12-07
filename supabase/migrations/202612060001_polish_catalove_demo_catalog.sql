-- Keep the Catalove showcase useful as a product catalog demo, not an ad for
-- Catalove itself. Update only rows that still have the original demo title so
-- a future migration never overwrites edits made by an operator.
with showcase_products (
  id, legacy_name, name, tagline, description, specs, flavor_notes
) as (
  values
    (
      'prod-gen-1', 'Sample 01 — Apparel', 'Kemeja Linen',
      'Potongan rileks untuk sehari-hari',
      'Contoh produk dengan pilihan ukuran dan ruang untuk menjelaskan bahan serta potongan.',
      '[{"label":"Bahan","value":"Linen"},{"label":"Ukuran","value":"M–L"}]'::jsonb,
      '["Linen","Ukuran M–L"]'::jsonb
    ),
    (
      'prod-gen-2', 'Sample 02 — Object', 'Cangkir Keramik',
      'Glasir matte, dibuat untuk harian',
      'Contoh produk rumah dengan foto detail dan pilihan warna glasir.',
      '[{"label":"Finishing","value":"Matte"},{"label":"Warna","value":"Sand atau arang"}]'::jsonb,
      '["Glasir matte","Dua warna"]'::jsonb
    ),
    (
      'prod-gen-3', 'Sample 03 — Fragrance', 'Parfum Botanical',
      'Aroma lembut dalam dua ukuran',
      'Contoh halaman produk parfum dengan pilihan ukuran dan detail aroma.',
      '[{"label":"Aroma","value":"Botanical"},{"label":"Ukuran","value":"50 ml atau 100 ml"}]'::jsonb,
      '["50 ml","100 ml"]'::jsonb
    ),
    (
      'prod-gen-4', 'Sample 04 — Carry', 'Tote Kanvas',
      'Tas ringan untuk membawa kebutuhan harian',
      'Contoh produk tas dan aksesori dengan pilihan warna serta beberapa foto detail.',
      '[{"label":"Bahan","value":"Kanvas"},{"label":"Warna","value":"Natural atau hitam"}]'::jsonb,
      '["Kanvas","Dua warna"]'::jsonb
    ),
    (
      'prod-gen-5', 'Sample 05 — Footwear', 'Sneaker Harian',
      'Bentuk sederhana dengan pilihan ukuran',
      'Contoh produk alas kaki yang menampilkan ukuran dan harga tiap pilihan.',
      '[{"label":"Jenis","value":"Sneaker kasual"},{"label":"Ukuran","value":"41 atau 42"}]'::jsonb,
      '["Ukuran 41","Ukuran 42"]'::jsonb
    ),
    (
      'prod-gen-6', 'Sample 06 — Custom Brand', 'Paket Hampers',
      'Hadiah siap dibagikan untuk momen khusus',
      'Contoh paket hadiah dengan pilihan ukuran dan rincian isi yang bisa disesuaikan.',
      '[{"label":"Kemasan","value":"Kotak hadiah"},{"label":"Pilihan","value":"Kecil atau besar"}]'::jsonb,
      '["Kemasan hadiah","Dua ukuran"]'::jsonb
    )
)
update public.products as product
set
  name = showcase.name,
  tagline = showcase.tagline,
  description = showcase.description,
  specs = showcase.specs,
  flavor_notes = showcase.flavor_notes,
  compare_at_price = null,
  badge = null,
  updated_at = now()
from showcase_products as showcase
where product.id = showcase.id
  and product.store_id = '00000000-0000-4000-8000-000000000001'::uuid
  and product.name = showcase.legacy_name;

update public.product_images as image
set alt_text = replacement.alt_text
from (values
  ('img-gen-1a', 'Kemeja linen warna netral'),
  ('img-gen-1b', 'Kemeja linen tampak dikenakan'),
  ('img-gen-2a', 'Cangkir keramik untuk kopi atau teh'),
  ('img-gen-2b', 'Detail permukaan keramik'),
  ('img-gen-3a', 'Ilustrasi botol parfum tanpa merek'),
  ('img-gen-3b', 'Detail ilustrasi parfum tanpa merek'),
  ('img-gen-4a', 'Tote kanvas warna natural'),
  ('img-gen-4b', 'Detail tote kanvas'),
  ('img-gen-5a', 'Sepatu kasual untuk penggunaan harian'),
  ('img-gen-6a', 'Paket hampers dalam kemasan hadiah')
) as replacement(id, alt_text)
where image.id = replacement.id
  and image.store_id = '00000000-0000-4000-8000-000000000001'::uuid;

update public.product_variants as variant
set name = replacement.name
from (values
  ('v-gen-11', 'Kecil'),
  ('v-gen-12', 'Besar')
) as replacement(id, name)
where variant.id = replacement.id
  and variant.store_id = '00000000-0000-4000-8000-000000000001'::uuid
  and variant.name in ('Starter Web', 'Full Custom');
