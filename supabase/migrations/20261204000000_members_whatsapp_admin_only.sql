-- Nomor WhatsApp pengurus hanya untuk admin (sama dengan cntitapd-web 20261204030000).
-- "Public read members" (USING true) membuka semua kolom ke anon, termasuk `whatsapp`. Policy baris tetap;
-- hak baca anon dipersempit per kolom. Admin (authenticated) tetap membaca semua kolom. Tidak ada data diubah.
REVOKE SELECT ON public.members FROM anon;
GRANT SELECT (id, tenure_id, division_id, sub_division_id, role_id, name, image, color, motto, responsibilities, sort_order, created_at, updated_at)
  ON public.members TO anon;

NOTIFY pgrst, 'reload schema';
