-- Kecualikan pendaftar dari undian doorprize (disetujui pemilik 18 Des 2026, sama dengan cnt-it-apd-web).
-- Aditif & idempoten: default membuat semua data lama tetap ikut undian. submissions sudah hanya bisa diubah
-- admin yang berwenang, dan RPC publik tidak menyentuh kolom ini.

ALTER TABLE public.submissions
    ADD COLUMN IF NOT EXISTS draw_excluded BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS draw_excluded_at TIMESTAMPTZ;

COMMENT ON COLUMN public.submissions.draw_excluded IS 'true = pendaftar tidak ikut diundi pada undian doorprize acara terkait';
COMMENT ON COLUMN public.submissions.draw_excluded_at IS 'Waktu pendaftar dikecualikan (null bila ikut undian)';

-- Rollback manual (hanya bila diperlukan; menghapus informasi pengecualian):
--   ALTER TABLE public.submissions DROP COLUMN IF EXISTS draw_excluded_at, DROP COLUMN IF EXISTS draw_excluded;

NOTIFY pgrst, 'reload schema';
