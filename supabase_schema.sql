-- ==============================================================================
-- SKEMA MASTER DATABASE SUPABASE UNTUK OFFICIAL WEBSITE BAPEKKRIS BANK MANDIRI
-- (Badan Pembinaan Kerohanian Kristen Bank Mandiri)
--
-- Blueprint Lengkap 20 Tabel (termasuk admin_profiles), Relasi Foreign Key, Indexing,
-- Row Level Security (RLS) berbasis peran admin, RPC publik, dan Storage Bucket (bapekkris-media).
--
-- MURNI STRUKTUR TABEL & RELASI TANPA DATA MOCK / SEED APAPUN (ZERO MOCK DATA).
-- Jalankan file ini langsung pada SQL Editor project Supabase baru Anda.
-- ==============================================================================

-- 1. Tabel Master Periode Kepengurusan (tenures)
CREATE TABLE IF NOT EXISTS public.tenures (
    id TEXT PRIMARY KEY,
    code TEXT NOT NULL,
    title TEXT NOT NULL,
    theme_tagline TEXT,
    hero_headline TEXT,
    hero_highlight TEXT,
    visi TEXT,
    misi JSONB DEFAULT '[]'::jsonb,
    is_active BOOLEAN DEFAULT false,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 2. Tabel Master Role & Jabatan Kepengurusan (tenure_roles)
CREATE TABLE IF NOT EXISTS public.tenure_roles (
    id TEXT PRIMARY KEY,
    tenure_id TEXT REFERENCES public.tenures(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    level TEXT DEFAULT '5',
    max_quota INT DEFAULT 0,
    requires_division BOOLEAN DEFAULT true,
    requires_sub_division BOOLEAN DEFAULT false,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Tabel Divisi / Komisi Pelayanan (divisions)
CREATE TABLE IF NOT EXISTS public.divisions (
    id TEXT PRIMARY KEY,
    tenure_id TEXT REFERENCES public.tenures(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    color TEXT DEFAULT '#003d79',
    motto TEXT,
    description TEXT,
    focus_areas JSONB DEFAULT '[]'::jsonb,
    is_recruiting BOOLEAN DEFAULT true,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 5. Tabel Sub-Divisi / Tim Kerja Pelayanan (sub_divisions)
CREATE TABLE IF NOT EXISTS public.sub_divisions (
    id TEXT PRIMARY KEY,
    division_id TEXT NOT NULL REFERENCES public.divisions(id) ON DELETE RESTRICT,
    name TEXT NOT NULL,
    code TEXT,
    description TEXT,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 6. Tabel Struktur Pengurus & Pelayan (members)
CREATE TABLE IF NOT EXISTS public.members (
    id TEXT PRIMARY KEY,
    tenure_id TEXT REFERENCES public.tenures(id) ON DELETE SET NULL,
    division_id TEXT REFERENCES public.divisions(id) ON DELETE SET NULL,
    sub_division_id TEXT REFERENCES public.sub_divisions(id) ON DELETE SET NULL,
    role_id TEXT REFERENCES public.tenure_roles(id) ON DELETE SET NULL,
    name TEXT NOT NULL,
    image TEXT,
    color TEXT,
    whatsapp TEXT,
    motto TEXT,
    responsibilities JSONB DEFAULT '[]'::jsonb,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 7. Tabel Program Kerja, Ibadah, & Kegiatan Rohani (events)
CREATE TABLE IF NOT EXISTS public.events (
    id TEXT PRIMARY KEY,
    tenure_id TEXT REFERENCES public.tenures(id) ON DELETE SET NULL,
    division_id TEXT REFERENCES public.divisions(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    category TEXT,
    start_date TEXT,
    end_date TEXT,
    location TEXT,
    peserta TEXT,
    description TEXT,
    total_rab NUMERIC DEFAULT 0,
    status TEXT DEFAULT 'Upcoming',
    is_public BOOLEAN DEFAULT false,
    is_limited BOOLEAN DEFAULT false,
    max_quota INT DEFAULT 0,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 8. Tabel Galeri Dokumentasi Ibadah & Kegiatan (galleries)
CREATE TABLE IF NOT EXISTS public.galleries (
    id TEXT PRIMARY KEY,
    tenure_id TEXT REFERENCES public.tenures(id) ON DELETE SET NULL,
    division_id TEXT REFERENCES public.divisions(id) ON DELETE SET NULL,
    event_id TEXT REFERENCES public.events(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    date TEXT,
    description TEXT,
    photos JSONB DEFAULT '[]'::jsonb,
    doc_links JSONB DEFAULT '[]'::jsonb,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 10. Tabel Formulir Pendaftaran Dinamis Kegiatan (forms)
CREATE TABLE IF NOT EXISTS public.forms (
    id TEXT PRIMARY KEY,
    tenure_id TEXT REFERENCES public.tenures(id) ON DELETE SET NULL,
    event_id TEXT REFERENCES public.events(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    subtitle TEXT,
    category TEXT,
    deadline TEXT,
    description TEXT,
    notes TEXT,
    fields JSONB DEFAULT '[]'::jsonb,
    is_open BOOLEAN DEFAULT true,
    requires_tracking BOOLEAN DEFAULT true,
    is_show_accepted BOOLEAN DEFAULT false,
    is_limited BOOLEAN DEFAULT false,
    max_quota INT DEFAULT 0,
    is_event_connected BOOLEAN DEFAULT false,
    is_lucky_draw BOOLEAN DEFAULT false,
    auto_check_in BOOLEAN NOT NULL DEFAULT false,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 11. Tabel Berkas Pendaftaran Masuk (submissions)
CREATE TABLE IF NOT EXISTS public.submissions (
    id TEXT PRIMARY KEY,
    form_id TEXT REFERENCES public.forms(id) ON DELETE CASCADE,
    data JSONB DEFAULT '{}'::jsonb,
    files JSONB DEFAULT '{}'::jsonb,
    status TEXT NOT NULL DEFAULT 'Submitted',
    admin_notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 12. Tabel Pengundian Doorprize Acara (lucky_draws)
CREATE TABLE IF NOT EXISTS public.lucky_draws (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    submission_id TEXT NOT NULL REFERENCES public.submissions(id) ON DELETE CASCADE,
    form_id TEXT REFERENCES public.forms(id) ON DELETE SET NULL,
    prize_name TEXT NOT NULL DEFAULT 'Doorprize Utama',
    drawn_at TIMESTAMPTZ DEFAULT now(),
    sort_order INT DEFAULT 0,
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 12. Tabel Daftar Hadir & RSVP Ibadah (event_rsvps)
CREATE TABLE IF NOT EXISTS public.event_rsvps (
    id TEXT PRIMARY KEY,
    event_id TEXT NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    attendee_name TEXT NOT NULL,
    attendance_mode TEXT NOT NULL DEFAULT 'Hadir Onsite',
    notes TEXT DEFAULT '',
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 14. Tabel Pusat Panduan & FAQ Bapekkris (faqs)
CREATE TABLE IF NOT EXISTS public.faqs (
    id TEXT PRIMARY KEY,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    category TEXT DEFAULT 'Umum',
    asked_by TEXT DEFAULT 'Admin Bapekkris',
    is_published BOOLEAN DEFAULT true,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 15. Tabel Katalog Asset Logo, Liturgi & Template Resmi (brand_assets)
CREATE TABLE IF NOT EXISTS public.brand_assets (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Logo & Brand',
    description TEXT DEFAULT '',
    file_url TEXT NOT NULL,
    preview_url TEXT DEFAULT '',
    file_type TEXT DEFAULT 'PDF / PNG',
    file_size TEXT DEFAULT '',
    badge TEXT DEFAULT 'Official Asset',
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 16. Tabel Pengaturan Visibilitas Halaman & Konfigurasi Global (page_settings)
CREATE TABLE IF NOT EXISTS public.page_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 17. Tabel Renungan Harian (daily_devotions)
CREATE TABLE IF NOT EXISTS public.daily_devotions (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    devotion_date DATE NOT NULL,
    scripture_ref TEXT NOT NULL,
    scripture_text TEXT DEFAULT '',
    body TEXT NOT NULL,
    prayer TEXT DEFAULT '',
    author TEXT DEFAULT 'Bapekkris Bank Mandiri',
    theme TEXT DEFAULT 'Iman & Pengharapan',
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 18. Tabel Master Kidung Jemaat & Lagu Rohani (worship_songs)
CREATE TABLE IF NOT EXISTS public.worship_songs (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    song_number TEXT,
    category TEXT DEFAULT 'Kidung Jemaat',
    key_signature TEXT DEFAULT 'C',
    author TEXT DEFAULT '',
    lyrics TEXT NOT NULL,
    youtube_url TEXT DEFAULT '',
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 19. Tabel Jadwal & Tata Ibadah Multimedia / EasyWorship (easy_worship_schedules)
CREATE TABLE IF NOT EXISTS public.easy_worship_schedules (
    id TEXT PRIMARY KEY,
    event_id TEXT REFERENCES public.events(id) ON DELETE SET NULL,
    title TEXT NOT NULL,
    service_date TEXT,
    items JSONB DEFAULT '[]'::jsonb,
    sort_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);
-- Tema tidak pernah disimpan bersama jadwal; kolom theme_settings dihapus (1 Des 2026)
ALTER TABLE public.easy_worship_schedules DROP COLUMN IF EXISTS theme_settings;

-- ==============================================================================
-- INDEXING UNTUK OPTIMASI QUERY
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_members_tenure_id ON public.members(tenure_id);
CREATE INDEX IF NOT EXISTS idx_members_division_id ON public.members(division_id);
CREATE INDEX IF NOT EXISTS idx_members_sub_division_id ON public.members(sub_division_id);
CREATE INDEX IF NOT EXISTS idx_sub_divisions_division_id ON public.sub_divisions(division_id);
CREATE INDEX IF NOT EXISTS idx_events_tenure_id ON public.events(tenure_id);
CREATE INDEX IF NOT EXISTS idx_events_is_public ON public.events(is_public);
CREATE INDEX IF NOT EXISTS idx_galleries_event_id ON public.galleries(event_id);
CREATE INDEX IF NOT EXISTS idx_forms_tenure_id ON public.forms(tenure_id);
CREATE INDEX IF NOT EXISTS idx_submissions_form_id ON public.submissions(form_id);
CREATE INDEX IF NOT EXISTS idx_lucky_draws_event_id ON public.lucky_draws(event_id);
CREATE INDEX IF NOT EXISTS idx_event_rsvps_event_id ON public.event_rsvps(event_id);
CREATE INDEX IF NOT EXISTS idx_devotions_date ON public.daily_devotions(devotion_date);
CREATE INDEX IF NOT EXISTS idx_songs_category ON public.worship_songs(category);

-- ==============================================================================
-- KEAMANAN AKSES: AKUN ADMIN MULTI-PERAN, RLS PER TABEL, RPC PUBLIK & STORAGE
-- ==============================================================================
ALTER TABLE public.event_rsvps DROP COLUMN IF EXISTS department_id;
DROP TABLE IF EXISTS public.departments CASCADE;
DROP TABLE IF EXISTS public.aspirasi CASCADE;

-- ------------------------------------------------------------------------------
-- 1. Detail pemenang undian & larangan pemenang ganda per acara
-- ------------------------------------------------------------------------------
-- Duplikat (submission yang sama menang dua kali di acara yang sama) dibersihkan,
-- menyisakan hasil undian paling awal, sebelum indeks unik dibuat.
DELETE FROM public.lucky_draws a
USING public.lucky_draws b
WHERE a.event_id = b.event_id
  AND a.submission_id = b.submission_id
  AND (a.drawn_at, a.id) > (b.drawn_at, b.id);

CREATE UNIQUE INDEX IF NOT EXISTS uq_lucky_draws_event_submission
    ON public.lucky_draws(event_id, submission_id);

-- ------------------------------------------------------------------------------
-- 2. Akun admin & peran
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_profiles (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    display_name TEXT DEFAULT '',
    role TEXT NOT NULL CHECK (role IN ('super_admin', 'division_admin')),
    division_id TEXT REFERENCES public.divisions(id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT division_admin_requires_division CHECK (role <> 'division_admin' OR division_id IS NOT NULL)
);

ALTER TABLE public.admin_profiles ENABLE ROW LEVEL SECURITY;

-- Helper otorisasi (SECURITY DEFINER agar dapat membaca admin_profiles dari dalam policy)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT EXISTS (SELECT 1 FROM public.admin_profiles WHERE user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT EXISTS (SELECT 1 FROM public.admin_profiles WHERE user_id = auth.uid() AND role = 'super_admin');
$$;

CREATE OR REPLACE FUNCTION public.can_manage_division(p_division_id TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.admin_profiles
        WHERE user_id = auth.uid()
          AND (role = 'super_admin' OR (role = 'division_admin' AND division_id = p_division_id))
    );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_event(p_event_id TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT public.is_super_admin() OR EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.id = p_event_id AND public.can_manage_division(e.division_id)
    );
$$;

CREATE OR REPLACE FUNCTION public.can_manage_form(p_form_id TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT public.is_super_admin() OR EXISTS (
        SELECT 1 FROM public.forms f
        JOIN public.events e ON e.id = f.event_id
        WHERE f.id = p_form_id AND public.can_manage_division(e.division_id)
    );
$$;

-- ------------------------------------------------------------------------------
-- 3. Hak akses dasar (GRANT). RLS di bawah membatasi baris yang boleh disentuh.
-- ------------------------------------------------------------------------------
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL ROUTINES IN SCHEMA public FROM anon, authenticated, PUBLIC;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON ROUTINES FROM anon, authenticated, PUBLIC;

GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON
    public.tenures, public.tenure_roles, public.divisions, public.sub_divisions,
    public.members, public.events, public.galleries, public.forms, public.faqs,
    public.brand_assets, public.page_settings, public.daily_devotions,
    public.worship_songs, public.easy_worship_schedules
TO anon;
GRANT INSERT ON public.faqs TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;

GRANT EXECUTE ON FUNCTION
    public.is_admin(), public.is_super_admin(), public.can_manage_division(TEXT),
    public.can_manage_event(TEXT), public.can_manage_form(TEXT)
TO anon, authenticated;

-- ------------------------------------------------------------------------------
-- 4. Row Level Security
-- ------------------------------------------------------------------------------
ALTER TABLE public.tenures ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenure_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sub_divisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.galleries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lucky_draws ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_rsvps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brand_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.page_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_devotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.worship_songs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.easy_worship_schedules ENABLE ROW LEVEL SECURITY;

-- Hapus seluruh policy lama "Public full access"
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOR tbl IN
        SELECT tablename FROM pg_tables WHERE schemaname = 'public'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS "Public full access %I" ON public.%I;', tbl, tbl);
    END LOOP;
END $$;

-- 4a. Konten publik: dibaca semua orang, diubah oleh super admin
DO $$
DECLARE
    tbl TEXT;
BEGIN
    FOREACH tbl IN ARRAY ARRAY[
        'tenures', 'tenure_roles', 'divisions', 'sub_divisions', 'brand_assets',
        'page_settings', 'daily_devotions', 'worship_songs', 'easy_worship_schedules'
    ]
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS "Public read %I" ON public.%I;', tbl, tbl);
        EXECUTE format('CREATE POLICY "Public read %I" ON public.%I FOR SELECT USING (true);', tbl, tbl);
        EXECUTE format('DROP POLICY IF EXISTS "Super admin write %I" ON public.%I;', tbl, tbl);
        EXECUTE format(
            'CREATE POLICY "Super admin write %I" ON public.%I FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());',
            tbl, tbl
        );
    END LOOP;
END $$;

-- 4b. Pengurus: publik baca, admin divisi kelola pengurus divisinya
DROP POLICY IF EXISTS "Public read members" ON public.members;
CREATE POLICY "Public read members" ON public.members FOR SELECT USING (true);
DROP POLICY IF EXISTS "Division admin write members" ON public.members;
CREATE POLICY "Division admin write members" ON public.members FOR ALL TO authenticated
    USING (public.can_manage_division(division_id))
    WITH CHECK (public.can_manage_division(division_id));

-- 4c. Acara: publik hanya melihat acara publik; admin melihat semua, menulis acara divisinya
DROP POLICY IF EXISTS "Read events" ON public.events;
CREATE POLICY "Read events" ON public.events FOR SELECT USING (is_public OR public.is_admin());
DROP POLICY IF EXISTS "Division admin write events" ON public.events;
CREATE POLICY "Division admin write events" ON public.events FOR ALL TO authenticated
    USING (public.can_manage_division(division_id))
    WITH CHECK (public.can_manage_division(division_id));

-- 4d. Galeri: publik baca, admin divisi kelola galeri divisi / acaranya
DROP POLICY IF EXISTS "Public read galleries" ON public.galleries;
CREATE POLICY "Public read galleries" ON public.galleries FOR SELECT USING (true);
DROP POLICY IF EXISTS "Division admin write galleries" ON public.galleries;
CREATE POLICY "Division admin write galleries" ON public.galleries FOR ALL TO authenticated
    USING (public.can_manage_division(division_id) OR public.can_manage_event(event_id))
    WITH CHECK (public.can_manage_division(division_id) OR public.can_manage_event(event_id));

-- 4e. Formulir: publik baca, super admin atau admin divisi pemilik acara terhubung menulis
DROP POLICY IF EXISTS "Public read forms" ON public.forms;
CREATE POLICY "Public read forms" ON public.forms FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin write forms" ON public.forms;
CREATE POLICY "Admin write forms" ON public.forms FOR ALL TO authenticated
    USING (public.is_super_admin() OR public.can_manage_event(event_id))
    WITH CHECK (public.is_super_admin() OR public.can_manage_event(event_id));

-- 4f. FAQ: publik melihat yang terbit & boleh mengirim pertanyaan (belum terbit)
DROP POLICY IF EXISTS "Read faqs" ON public.faqs;
CREATE POLICY "Read faqs" ON public.faqs FOR SELECT USING (is_published OR public.is_admin());
DROP POLICY IF EXISTS "Public ask faqs" ON public.faqs;
CREATE POLICY "Public ask faqs" ON public.faqs FOR INSERT TO anon, authenticated
    WITH CHECK (
        is_published = false
        AND char_length(question) BETWEEN 8 AND 1000
        AND char_length(coalesce(asked_by, '')) <= 120
    );
DROP POLICY IF EXISTS "Super admin write faqs" ON public.faqs;
CREATE POLICY "Super admin write faqs" ON public.faqs FOR ALL TO authenticated
    USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- 4g. Data pribadi: hanya admin yang berwenang atas formulir / acaranya
DROP POLICY IF EXISTS "Admin manage submissions" ON public.submissions;
CREATE POLICY "Admin manage submissions" ON public.submissions FOR ALL TO authenticated
    USING (public.can_manage_form(form_id)) WITH CHECK (public.can_manage_form(form_id));

DROP POLICY IF EXISTS "Admin manage event_rsvps" ON public.event_rsvps;
CREATE POLICY "Admin manage event_rsvps" ON public.event_rsvps FOR ALL TO authenticated
    USING (public.can_manage_event(event_id)) WITH CHECK (public.can_manage_event(event_id));

DROP POLICY IF EXISTS "Admin manage lucky_draws" ON public.lucky_draws;
CREATE POLICY "Admin manage lucky_draws" ON public.lucky_draws FOR ALL TO authenticated
    USING (public.can_manage_event(event_id)) WITH CHECK (public.can_manage_event(event_id));

-- 4h. Profil admin: admin melihat profilnya sendiri, super admin mengelola semuanya
DROP POLICY IF EXISTS "Read admin_profiles" ON public.admin_profiles;
CREATE POLICY "Read admin_profiles" ON public.admin_profiles FOR SELECT TO authenticated
    USING (user_id = (SELECT auth.uid()) OR public.is_super_admin());
DROP POLICY IF EXISTS "Super admin write admin_profiles" ON public.admin_profiles;
CREATE POLICY "Super admin write admin_profiles" ON public.admin_profiles FOR ALL TO authenticated
    USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- ------------------------------------------------------------------------------
-- 5. RPC publik (SECURITY DEFINER, hanya mengembalikan data seperlunya)
-- ------------------------------------------------------------------------------

-- Tenggat formulir disimpan sebagai teks waktu WIB ("YYYY-MM-DD" atau "YYYY-MM-DDTHH:MM[:SS]").
-- Tanpa jam berarti akhir hari; tanpa detik berarti detik ke-59 (sama dengan tampilan di web).
CREATE OR REPLACE FUNCTION public.parse_wib_deadline(p_deadline TEXT)
RETURNS TIMESTAMPTZ LANGUAGE plpgsql IMMUTABLE SET search_path = public AS $$
DECLARE
    m TEXT[];
    v_time TEXT;
BEGIN
    IF p_deadline IS NULL OR btrim(p_deadline) = '' THEN
        RETURN NULL;
    END IF;
    m := regexp_match(btrim(p_deadline), '^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2})(:\d{2})?)?');
    IF m IS NULL THEN
        RETURN NULL;
    END IF;
    v_time := CASE WHEN m[2] IS NULL THEN '23:59:59' ELSE m[2] || coalesce(m[3], ':59') END;
    RETURN ((m[1] || ' ' || v_time)::TIMESTAMP) AT TIME ZONE 'Asia/Jakarta';
EXCEPTION WHEN others THEN
    RETURN NULL;
END;
$$;

-- Jumlah pendaftar per formulir (tanpa yang ditolak) & jumlah RSVP per acara publik
CREATE OR REPLACE FUNCTION public.get_registration_counts()
RETURNS TABLE (kind TEXT, ref_id TEXT, total INT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT 'form'::TEXT, s.form_id, count(*)::INT
    FROM public.submissions s
    WHERE s.form_id IS NOT NULL AND s.status NOT IN ('Rejected', 'Ditolak')
    GROUP BY s.form_id
    UNION ALL
    SELECT 'event'::TEXT, r.event_id, count(*)::INT
    FROM public.event_rsvps r
    JOIN public.events e ON e.id = r.event_id AND e.is_public
    GROUP BY r.event_id;
$$;

-- Daftar rekan yang sudah konfirmasi hadir (nama & mode kehadiran saja)
CREATE OR REPLACE FUNCTION public.get_event_attendees(p_event_id TEXT)
RETURNS TABLE (id TEXT, attendee_name TEXT, attendance_mode TEXT, created_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT r.id, r.attendee_name, r.attendance_mode, r.created_at
    FROM public.event_rsvps r
    JOIN public.events e ON e.id = r.event_id AND e.is_public
    WHERE r.event_id = p_event_id
    ORDER BY r.created_at DESC
    LIMIT 50;
$$;

-- Cek apakah nilai pada field unik sudah pernah didaftarkan (hanya untuk field bertanda isUnique)
CREATE OR REPLACE FUNCTION public.is_submission_value_taken(p_form_id TEXT, p_field_id TEXT, p_value TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.forms f, jsonb_array_elements(f.fields) fld
        WHERE f.id = p_form_id AND fld->>'id' = p_field_id AND fld->>'isUnique' = 'true'
    )
    AND EXISTS (
        SELECT 1 FROM public.submissions s
        WHERE s.form_id = p_form_id
          AND lower(btrim(s.data->>p_field_id)) = lower(btrim(p_value))
    );
$$;

-- Pelacak status mandiri: cocok persis dengan ID pendaftaran atau field indeks pencarian
-- Cek Status: hanya status, catatan panitia, nama & keterangan singkat (bukan seluruh isi formulir)
DROP FUNCTION IF EXISTS public.track_submissions(TEXT);
CREATE OR REPLACE FUNCTION public.track_submissions(p_query TEXT)
RETURNS TABLE (id TEXT, form_id TEXT, status TEXT, admin_notes TEXT, participant_name TEXT, participant_detail TEXT, created_at TIMESTAMPTZ)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
    q TEXT := lower(btrim(coalesce(p_query, '')));
    q_clean TEXT := regexp_replace(lower(btrim(coalesce(p_query, ''))), '\s+', '', 'g');
    q_digits TEXT := regexp_replace(coalesce(p_query, ''), '\D', '', 'g');
BEGIN
    IF char_length(q) < 3 THEN
        RETURN;
    END IF;
    RETURN QUERY
    SELECT
        s.id,
        s.form_id,
        s.status,
        s.admin_notes,
        coalesce(nullif(s.data->>nf.fid, ''), ''),
        coalesce(s.data->>df.fid, ''),
        s.created_at
    FROM public.submissions s
    JOIN public.forms f ON f.id = s.form_id
    LEFT JOIN LATERAL (
        SELECT fld->>'id' AS fid
        FROM jsonb_array_elements(f.fields) WITH ORDINALITY AS t(fld, ord)
        WHERE coalesce(fld->>'type', '') <> 'file'
        ORDER BY (coalesce(fld->>'label', '') ~* '(nama|name|squad|tim)') DESC, ord
        LIMIT 1
    ) nf ON true
    LEFT JOIN LATERAL (
        -- Hanya kolom yang memang keterangan (unit/divisi/pilihan); tidak pernah NIP/WA/email
        SELECT fld->>'id' AS fid
        FROM jsonb_array_elements(f.fields) WITH ORDINALITY AS t(fld, ord)
        WHERE coalesce(fld->>'type', '') <> 'file'
          AND (fld->>'id') IS DISTINCT FROM nf.fid
          AND coalesce(fld->>'label', '') ~* '(unit|department|dept|divisi|pilihan|cabor)'
        ORDER BY ord
        LIMIT 1
    ) df ON true
    WHERE f.requires_tracking IS NOT FALSE
      AND (
        lower(s.id) IN (q, q_clean)
        OR EXISTS (
            SELECT 1 FROM jsonb_array_elements(f.fields) fld
            WHERE fld->>'isSearchIndex' = 'true'
              AND (
                lower(btrim(s.data->>(fld->>'id'))) = q
                OR regexp_replace(lower(s.data->>(fld->>'id')), '\s+', '', 'g') = q_clean
                OR (char_length(q_digits) >= 4 AND regexp_replace(s.data->>(fld->>'id'), '\D', '', 'g') = q_digits)
              )
        )
      )
    ORDER BY s.created_at DESC
    LIMIT 20;
END;
$$;

-- Pengumuman peserta diterima: hanya nama & keterangan singkat, untuk formulir yang mengaktifkannya
CREATE OR REPLACE FUNCTION public.get_accepted_submissions(p_form_id TEXT)
RETURNS TABLE (id TEXT, form_id TEXT, created_at TIMESTAMPTZ, admin_notes TEXT, participant_name TEXT, participant_detail TEXT)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    WITH form_fields AS (
        SELECT fld->>'id' AS fid, coalesce(fld->>'label', '') AS label, ord
        FROM public.forms f, jsonb_array_elements(f.fields) WITH ORDINALITY AS t(fld, ord)
        WHERE f.id = p_form_id AND f.is_show_accepted AND coalesce(fld->>'type', '') <> 'file'
    ),
    name_field AS (
        SELECT fid FROM form_fields
        ORDER BY (label ~* '(nama|name|squad|tim)') DESC, ord
        LIMIT 1
    ),
    detail_field AS (
        SELECT fid FROM form_fields
        WHERE fid IS DISTINCT FROM (SELECT fid FROM name_field)
        ORDER BY (label ~* '(unit|department|dept|divisi|pilihan|cabor)') DESC, ord
        LIMIT 1
    )
    SELECT
        s.id,
        s.form_id,
        s.created_at,
        s.admin_notes,
        coalesce(nullif(s.data->>(SELECT fid FROM name_field), ''), 'Peserta Terpilih'),
        coalesce(s.data->>(SELECT fid FROM detail_field), '')
    FROM public.submissions s
    WHERE s.form_id = p_form_id
      AND s.status IN ('Accepted', 'Diterima')
      AND EXISTS (SELECT 1 FROM form_fields)
    ORDER BY s.created_at;
$$;

-- Pendaftaran formulir publik: kunci baris formulir agar kuota & keunikan diperiksa atomik
-- Tanggal hari ini (WIB) berada di dalam rentang tanggal acara? (start_date/end_date disimpan 'YYYY-MM-DDTHH:MM' WIB)
CREATE OR REPLACE FUNCTION public.is_event_day_wib(p_event_id TEXT)
RETURNS BOOLEAN LANGUAGE sql STABLE SET search_path = public AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.events e
        WHERE e.id = p_event_id
          AND substring(e.start_date FROM '^\d{4}-\d{2}-\d{2}') IS NOT NULL
          AND (now() AT TIME ZONE 'Asia/Jakarta')::date
              BETWEEN substring(e.start_date FROM '^\d{4}-\d{2}-\d{2}')::date
                  AND coalesce(substring(e.end_date FROM '^\d{4}-\d{2}-\d{2}'), substring(e.start_date FROM '^\d{4}-\d{2}-\d{2}'))::date
    );
$$;
REVOKE ALL ON FUNCTION public.is_event_day_wib(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_event_day_wib(TEXT) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.submit_form(p_form_id TEXT, p_data JSONB, p_files JSONB DEFAULT '{}'::jsonb)
RETURNS TEXT LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_form public.forms%ROWTYPE;
    v_deadline TIMESTAMPTZ;
    v_count INT;
    v_field JSONB;
    v_value TEXT;
    v_id TEXT := 'sub-' || gen_random_uuid()::TEXT;
    v_checked_in TIMESTAMPTZ;
BEGIN
    IF p_data IS NULL OR jsonb_typeof(p_data) <> 'object' THEN
        RAISE EXCEPTION 'INVALID_PAYLOAD';
    END IF;
    IF octet_length(p_data::TEXT) > 50000 OR octet_length(coalesce(p_files, '{}'::jsonb)::TEXT) > 20000 THEN
        RAISE EXCEPTION 'PAYLOAD_TOO_LARGE';
    END IF;

    SELECT * INTO v_form FROM public.forms WHERE id = p_form_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'FORM_NOT_FOUND';
    END IF;
    IF v_form.is_open IS FALSE THEN
        RAISE EXCEPTION 'FORM_CLOSED';
    END IF;

    v_deadline := public.parse_wib_deadline(v_form.deadline);
    IF v_deadline IS NOT NULL AND now() > v_deadline THEN
        RAISE EXCEPTION 'FORM_DEADLINE_PASSED';
    END IF;

    IF v_form.is_limited AND v_form.max_quota > 0 THEN
        SELECT count(*) INTO v_count
        FROM public.submissions
        WHERE form_id = p_form_id AND status NOT IN ('Rejected', 'Ditolak');
        IF v_count >= v_form.max_quota THEN
            RAISE EXCEPTION 'FORM_QUOTA_FULL';
        END IF;
    END IF;

    FOR v_field IN SELECT * FROM jsonb_array_elements(v_form.fields) LOOP
        IF v_field->>'isUnique' = 'true' THEN
            v_value := lower(btrim(p_data->>(v_field->>'id')));
            IF v_value IS NOT NULL AND v_value <> '' AND EXISTS (
                SELECT 1 FROM public.submissions s
                WHERE s.form_id = p_form_id AND lower(btrim(s.data->>(v_field->>'id'))) = v_value
            ) THEN
                RAISE EXCEPTION 'FORM_DUPLICATE:%', v_field->>'id';
            END IF;
        END IF;
    END LOOP;

    -- Auto check-in: only on the event day (WIB) of the connected event
    IF v_form.auto_check_in AND v_form.is_event_connected AND v_form.event_id IS NOT NULL
       AND public.is_event_day_wib(v_form.event_id) THEN
        v_checked_in := now();
    END IF;

    INSERT INTO public.submissions (id, form_id, data, files, status, admin_notes, checked_in_at)
    VALUES (v_id, p_form_id, p_data, coalesce(p_files, '{}'::jsonb), 'Submitted', '', v_checked_in);

    RETURN v_id;
END;
$$;

-- RSVP publik: hanya untuk acara publik, kuota acara diperiksa atomik
CREATE OR REPLACE FUNCTION public.submit_rsvp(p_event_id TEXT, p_attendee_name TEXT, p_attendance_mode TEXT, p_notes TEXT DEFAULT '')
RETURNS TEXT LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_event public.events%ROWTYPE;
    v_count INT;
    v_id TEXT := 'rsvp-' || gen_random_uuid()::TEXT;
BEGIN
    IF char_length(btrim(coalesce(p_attendee_name, ''))) NOT BETWEEN 1 AND 120
       OR char_length(coalesce(p_notes, '')) > 500
       OR char_length(coalesce(p_attendance_mode, '')) > 60 THEN
        RAISE EXCEPTION 'INVALID_PAYLOAD';
    END IF;

    SELECT * INTO v_event FROM public.events WHERE id = p_event_id AND is_public FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'EVENT_NOT_FOUND';
    END IF;

    IF v_event.is_limited AND v_event.max_quota > 0 THEN
        SELECT count(*) INTO v_count FROM public.event_rsvps WHERE event_id = p_event_id;
        IF v_count >= v_event.max_quota THEN
            RAISE EXCEPTION 'RSVP_QUOTA_FULL';
        END IF;
    END IF;

    INSERT INTO public.event_rsvps (id, event_id, attendee_name, attendance_mode, notes)
    VALUES (v_id, p_event_id, btrim(p_attendee_name), coalesce(nullif(btrim(p_attendance_mode), ''), 'Hadir Onsite'), coalesce(btrim(p_notes), ''));

    RETURN v_id;
END;
$$;

-- Kelola akun admin (super admin). Akun dibuat lebih dulu di Supabase Auth.
CREATE OR REPLACE FUNCTION public.assign_admin_role(p_email TEXT, p_role TEXT, p_division_id TEXT DEFAULT NULL, p_display_name TEXT DEFAULT '')
RETURNS UUID LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_user_id UUID;
BEGIN
    IF NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'NOT_AUTHORIZED';
    END IF;
    SELECT id INTO v_user_id FROM auth.users WHERE lower(email) = lower(btrim(p_email));
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'USER_NOT_FOUND';
    END IF;
    IF v_user_id = auth.uid() AND p_role <> 'super_admin' THEN
        RAISE EXCEPTION 'CANNOT_DEMOTE_SELF';
    END IF;

    INSERT INTO public.admin_profiles (user_id, email, display_name, role, division_id)
    VALUES (v_user_id, lower(btrim(p_email)), coalesce(p_display_name, ''), p_role,
            CASE WHEN p_role = 'division_admin' THEN p_division_id ELSE NULL END)
    ON CONFLICT (user_id) DO UPDATE SET
        email = EXCLUDED.email,
        display_name = EXCLUDED.display_name,
        role = EXCLUDED.role,
        division_id = EXCLUDED.division_id,
        updated_at = now();

    RETURN v_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.revoke_admin_role(p_user_id UUID)
RETURNS VOID LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'NOT_AUTHORIZED';
    END IF;
    IF p_user_id = auth.uid() THEN
        RAISE EXCEPTION 'CANNOT_REVOKE_SELF';
    END IF;
    DELETE FROM public.admin_profiles WHERE user_id = p_user_id;
END;
$$;

-- Fungsi baru mewarisi EXECUTE untuk PUBLIC; cabut dulu lalu beri eksplisit
REVOKE ALL ON FUNCTION
    public.track_submissions(TEXT), public.get_registration_counts(), public.get_event_attendees(TEXT),
    public.is_submission_value_taken(TEXT, TEXT, TEXT), public.get_accepted_submissions(TEXT),
    public.submit_form(TEXT, JSONB, JSONB), public.submit_rsvp(TEXT, TEXT, TEXT, TEXT),
    public.assign_admin_role(TEXT, TEXT, TEXT, TEXT), public.revoke_admin_role(UUID)
FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION
    public.parse_wib_deadline(TEXT),
    public.get_registration_counts(),
    public.get_event_attendees(TEXT),
    public.is_submission_value_taken(TEXT, TEXT, TEXT),
    public.track_submissions(TEXT),
    public.get_accepted_submissions(TEXT),
    public.submit_form(TEXT, JSONB, JSONB),
    public.submit_rsvp(TEXT, TEXT, TEXT, TEXT)
TO anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.assign_admin_role(TEXT, TEXT, TEXT, TEXT),
    public.revoke_admin_role(UUID)
TO authenticated;

-- ------------------------------------------------------------------------------
-- 6. Storage: publik hanya boleh mengunggah lampiran pendaftaran; sisanya admin
-- ------------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('bapekkris-media', 'bapekkris-media', true, 20971520)
ON CONFLICT (id) DO UPDATE SET public = true, file_size_limit = 20971520;

DROP POLICY IF EXISTS "Public Access bapekkris-media" ON storage.objects;
DROP POLICY IF EXISTS "Public Access cnt-media" ON storage.objects;

DROP POLICY IF EXISTS "Public upload submission files" ON storage.objects;
CREATE POLICY "Public upload submission files" ON storage.objects FOR INSERT TO anon, authenticated
    WITH CHECK (
        bucket_id = 'bapekkris-media'
        AND (storage.foldername(name))[1] = 'submissions'
        AND lower(storage.extension(name)) = ANY (ARRAY[
            'pdf', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'heic', 'heif',
            'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv',
            'zip', 'rar', '7z', 'mp3', 'mp4', 'mov'
        ])
    );

DROP POLICY IF EXISTS "Admin manage media" ON storage.objects;
CREATE POLICY "Admin manage media" ON storage.objects FOR ALL TO authenticated
    USING (bucket_id = 'bapekkris-media' AND public.is_admin())
    WITH CHECK (bucket_id = 'bapekkris-media' AND public.is_admin());

-- ------------------------------------------------------------------------------
-- 7. Super admin pertama (jalankan sekali setelah membuat user di Authentication → Users):
--
--   INSERT INTO public.admin_profiles (user_id, email, role)
--   SELECT id, lower(email), 'super_admin' FROM auth.users WHERE lower(email) = lower('EMAIL_ADMIN_ANDA')
--   ON CONFLICT (user_id) DO UPDATE SET role = 'super_admin', division_id = NULL, updated_at = now();
-- ------------------------------------------------------------------------------

-- ==============================================================================
-- CHECK-IN KEHADIRAN DI LOKASI ACARA
-- ==============================================================================
ALTER TABLE public.submissions ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMPTZ;
ALTER TABLE public.event_rsvps ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMPTZ;
-- Siapa yang melakukan check-in tercatat di admin_audit_log; kolom checked_in_by dihapus (1 Des 2026)
ALTER TABLE public.submissions DROP COLUMN IF EXISTS checked_in_by;
ALTER TABLE public.event_rsvps DROP COLUMN IF EXISTS checked_in_by;

-- Hasil: status = 'checked_in' (baru ditandai) | 'already' (sudah hadir sebelumnya) | 'not_found'
CREATE OR REPLACE FUNCTION public.check_in_registration(p_event_id TEXT, p_code TEXT)
RETURNS TABLE (status TEXT, kind TEXT, registration_id TEXT, checked_in_at TIMESTAMPTZ)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
    v_code TEXT := btrim(coalesce(p_code, ''));
    v_code_lower TEXT := lower(btrim(coalesce(p_code, '')));
    v_digits TEXT := regexp_replace(coalesce(p_code, ''), '\D', '', 'g');
    v_form_id TEXT;
    v_id TEXT;
    v_checked TIMESTAMPTZ;
BEGIN
    IF NOT public.can_manage_event(p_event_id) THEN
        RAISE EXCEPTION 'NOT_AUTHORIZED';
    END IF;
    IF char_length(v_code) < 3 THEN
        RETURN QUERY SELECT 'not_found'::TEXT, NULL::TEXT, NULL::TEXT, NULL::TIMESTAMPTZ;
        RETURN;
    END IF;

    -- 1. RSVP langsung ke acara ini
    SELECT r.id, r.checked_in_at INTO v_id, v_checked
    FROM public.event_rsvps r
    WHERE r.event_id = p_event_id AND lower(r.id) = v_code_lower
    FOR UPDATE;
    IF FOUND THEN
        IF v_checked IS NOT NULL THEN
            RETURN QUERY SELECT 'already'::TEXT, 'rsvp'::TEXT, v_id, v_checked;
            RETURN;
        END IF;
        UPDATE public.event_rsvps SET checked_in_at = now(), updated_at = now()
        WHERE id = v_id RETURNING event_rsvps.checked_in_at INTO v_checked;
        RETURN QUERY SELECT 'checked_in'::TEXT, 'rsvp'::TEXT, v_id, v_checked;
        RETURN;
    END IF;

    -- 2. Pendaftaran lewat formulir yang terhubung ke acara: cocok ID atau field indeks pencarian
    SELECT f.id INTO v_form_id
    FROM public.forms f
    WHERE f.event_id = p_event_id AND f.is_event_connected
    ORDER BY f.updated_at DESC NULLS LAST
    LIMIT 1;

    IF v_form_id IS NOT NULL THEN
        SELECT s.id, s.checked_in_at INTO v_id, v_checked
        FROM public.submissions s
        JOIN public.forms f ON f.id = s.form_id
        WHERE s.form_id = v_form_id
          AND s.status NOT IN ('Rejected', 'Ditolak')
          AND (
            lower(s.id) = v_code_lower
            OR EXISTS (
                SELECT 1 FROM jsonb_array_elements(f.fields) fld
                WHERE fld->>'isSearchIndex' = 'true'
                  AND (
                    lower(btrim(s.data->>(fld->>'id'))) = v_code_lower
                    OR (char_length(v_digits) >= 4 AND regexp_replace(s.data->>(fld->>'id'), '\D', '', 'g') = v_digits)
                  )
            )
          )
        ORDER BY s.created_at
        LIMIT 1
        FOR UPDATE OF s;
        IF FOUND THEN
            IF v_checked IS NOT NULL THEN
                RETURN QUERY SELECT 'already'::TEXT, 'submission'::TEXT, v_id, v_checked;
                RETURN;
            END IF;
            UPDATE public.submissions SET checked_in_at = now(), updated_at = now()
            WHERE id = v_id RETURNING submissions.checked_in_at INTO v_checked;
            RETURN QUERY SELECT 'checked_in'::TEXT, 'submission'::TEXT, v_id, v_checked;
            RETURN;
        END IF;
    END IF;

    RETURN QUERY SELECT 'not_found'::TEXT, NULL::TEXT, NULL::TEXT, NULL::TIMESTAMPTZ;
END;
$$;

-- Membatalkan check-in yang salah pindai
CREATE OR REPLACE FUNCTION public.undo_check_in(p_event_id TEXT, p_registration_id TEXT)
RETURNS VOID LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF NOT public.can_manage_event(p_event_id) THEN
        RAISE EXCEPTION 'NOT_AUTHORIZED';
    END IF;
    UPDATE public.event_rsvps SET checked_in_at = NULL, updated_at = now()
    WHERE id = p_registration_id AND event_id = p_event_id;
    UPDATE public.submissions s SET checked_in_at = NULL, updated_at = now()
    FROM public.forms f
    WHERE s.id = p_registration_id AND f.id = s.form_id AND f.event_id = p_event_id;
END;
$$;

REVOKE ALL ON FUNCTION public.check_in_registration(TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.undo_check_in(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_in_registration(TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.undo_check_in(TEXT, TEXT) TO authenticated;

-- ==============================================================================
-- POKOK DOA (PRAYER REQUESTS)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.prayer_requests (
    id TEXT PRIMARY KEY DEFAULT ('prayer-' || gen_random_uuid()::TEXT),
    requester_name TEXT NOT NULL DEFAULT '',
    request TEXT NOT NULL,
    is_anonymous BOOLEAN NOT NULL DEFAULT false,
    is_private BOOLEAN NOT NULL DEFAULT false,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'answered', 'archived')),
    prayed_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now(),
    CONSTRAINT prayer_request_length CHECK (char_length(request) BETWEEN 10 AND 1000),
    CONSTRAINT prayer_name_length CHECK (char_length(requester_name) <= 120)
);

CREATE INDEX IF NOT EXISTS idx_prayer_requests_status ON public.prayer_requests(status, created_at DESC);

ALTER TABLE public.prayer_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.prayer_requests FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.prayer_requests TO authenticated;

DROP POLICY IF EXISTS "Super admin manage prayer_requests" ON public.prayer_requests;
CREATE POLICY "Super admin manage prayer_requests" ON public.prayer_requests FOR ALL TO authenticated
    USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

-- Kirim permohonan doa (selalu berstatus menunggu peninjauan)
CREATE OR REPLACE FUNCTION public.submit_prayer_request(p_name TEXT, p_request TEXT, p_is_anonymous BOOLEAN DEFAULT false, p_is_private BOOLEAN DEFAULT false)
RETURNS TEXT LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_id TEXT;
BEGIN
    IF char_length(btrim(coalesce(p_request, ''))) NOT BETWEEN 10 AND 1000
       OR char_length(btrim(coalesce(p_name, ''))) > 120 THEN
        RAISE EXCEPTION 'INVALID_PAYLOAD';
    END IF;
    INSERT INTO public.prayer_requests (requester_name, request, is_anonymous, is_private)
    VALUES (btrim(coalesce(p_name, '')), btrim(p_request), coalesce(p_is_anonymous, false), coalesce(p_is_private, false))
    RETURNING id INTO v_id;
    RETURN v_id;
END;
$$;

-- Dinding doa: hanya permohonan publik yang disetujui / terjawab; nama anonim disamarkan
CREATE OR REPLACE FUNCTION public.get_prayer_wall()
RETURNS TABLE (id TEXT, display_name TEXT, request TEXT, status TEXT, prayed_count INT, created_at TIMESTAMPTZ)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT p.id,
           CASE WHEN p.is_anonymous OR btrim(p.requester_name) = '' THEN 'Anonim' ELSE p.requester_name END,
           p.request, p.status, p.prayed_count, p.created_at
    FROM public.prayer_requests p
    WHERE p.status IN ('approved', 'answered') AND NOT p.is_private
    ORDER BY (p.status = 'answered'), p.created_at DESC
    LIMIT 100;
$$;

-- "Saya turut mendoakan": menambah hitungan pada permohonan yang tampil di dinding doa
CREATE OR REPLACE FUNCTION public.pray_for_request(p_id TEXT)
RETURNS INT LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_count INT;
BEGIN
    UPDATE public.prayer_requests
    SET prayed_count = prayed_count + 1
    WHERE id = p_id AND status IN ('approved', 'answered') AND NOT is_private
    RETURNING prayed_count INTO v_count;
    IF v_count IS NULL THEN
        RAISE EXCEPTION 'PRAYER_NOT_FOUND';
    END IF;
    RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_prayer_request(TEXT, TEXT, BOOLEAN, BOOLEAN) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_prayer_wall() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.pray_for_request(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_prayer_request(TEXT, TEXT, BOOLEAN, BOOLEAN) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_prayer_wall() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pray_for_request(TEXT) TO anon, authenticated;

-- ==============================================================================
-- ANALYTICS RINGAN (TANPA DATA PRIBADI)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.page_view_daily (
    day DATE NOT NULL,
    page TEXT NOT NULL,
    views INT NOT NULL DEFAULT 0,
    PRIMARY KEY (day, page)
);

ALTER TABLE public.page_view_daily ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.page_view_daily FROM anon, authenticated;

-- Halaman yang dihitung: halaman publik situs. Nilai lain diabaikan tanpa error.
CREATE OR REPLACE FUNCTION public.track_page_view(p_page TEXT)
RETURNS VOID LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
BEGIN
    IF p_page IS NULL OR p_page NOT IN ('home', 'organisasi', 'event', 'renungan', 'alkitab', 'lagu', 'doa', 'easyworship', 'galeri', 'assets', 'form') THEN
        RETURN;
    END IF;
    INSERT INTO public.page_view_daily (day, page, views)
    VALUES ((now() AT TIME ZONE 'Asia/Jakarta')::DATE, p_page, 1)
    ON CONFLICT (day, page) DO UPDATE SET views = page_view_daily.views + 1;
END;
$$;

-- Statistik N hari terakhir (maks. 366), khusus super admin
CREATE OR REPLACE FUNCTION public.get_page_view_stats(p_days INT DEFAULT 30)
RETURNS TABLE (day DATE, page TEXT, views INT)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
BEGIN
    IF NOT public.is_super_admin() THEN
        RAISE EXCEPTION 'NOT_AUTHORIZED';
    END IF;
    RETURN QUERY
    SELECT v.day, v.page, v.views
    FROM public.page_view_daily v
    WHERE v.day > (now() AT TIME ZONE 'Asia/Jakarta')::DATE - LEAST(GREATEST(coalesce(p_days, 30), 1), 366)
    ORDER BY v.day, v.page;
END;
$$;

REVOKE ALL ON FUNCTION public.track_page_view(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_page_view_stats(INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.track_page_view(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_page_view_stats(INT) TO authenticated;

NOTIFY pgrst, 'reload schema';

-- ==============================================================================
-- AUDIT LOG ADMIN (SIAPA MENGUBAH APA)
--
-- Setiap tambah/ubah/hapus oleh admin yang sedang masuk pada tabel konten dicatat oleh trigger,
-- sehingga perubahan lewat portal maupun langsung lewat API sama-sama terekam. Aksi publik
-- (formulir, RSVP, pokok doa, statistik kunjungan) tidak dicatat karena tidak membawa sesi admin.
-- Hanya super admin yang dapat membaca; tidak ada yang dapat mengubah atau menghapus entri.
-- Idempotent.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.admin_audit_log (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    actor_id UUID,
    actor_email TEXT,
    actor_role TEXT,
    action TEXT NOT NULL CHECK (action IN ('insert', 'update', 'delete')),
    table_name TEXT NOT NULL,
    row_id TEXT,
    summary TEXT,
    changed_fields TEXT[],
    old_data JSONB,
    new_data JSONB
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_log_time ON public.admin_audit_log(occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_table ON public.admin_audit_log(table_name, occurred_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_log_actor ON public.admin_audit_log(actor_email, occurred_at DESC);

ALTER TABLE public.admin_audit_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admin_audit_log FROM anon, authenticated;
GRANT SELECT ON public.admin_audit_log TO authenticated;

DROP POLICY IF EXISTS admin_audit_log_super_admin_read ON public.admin_audit_log;
CREATE POLICY admin_audit_log_super_admin_read ON public.admin_audit_log
    FOR SELECT TO authenticated USING (public.is_super_admin());

CREATE OR REPLACE FUNCTION public.log_admin_change()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_profile public.admin_profiles%ROWTYPE;
    v_old JSONB := CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) END;
    v_new JSONB := CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) END;
    v_row JSONB := coalesce(v_new, v_old);
    v_changed TEXT[];
BEGIN
    IF v_uid IS NULL THEN
        RETURN NULL;
    END IF;
    SELECT * INTO v_profile FROM public.admin_profiles WHERE user_id = v_uid;
    IF NOT FOUND THEN
        RETURN NULL;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        SELECT array_agg(n.key ORDER BY n.key) INTO v_changed
        FROM jsonb_each(v_new) n
        WHERE n.key NOT IN ('updated_at') AND n.value IS DISTINCT FROM (v_old -> n.key);
        -- Saves that change nothing but the timestamp are not worth an entry
        IF v_changed IS NULL THEN
            RETURN NULL;
        END IF;
    END IF;

    INSERT INTO public.admin_audit_log (actor_id, actor_email, actor_role, action, table_name, row_id, summary, changed_fields, old_data, new_data)
    VALUES (
        v_uid,
        v_profile.email,
        v_profile.role,
        lower(TG_OP),
        TG_TABLE_NAME,
        coalesce(v_row ->> 'id', v_row ->> 'key', v_row ->> 'user_id'),
        left(coalesce(v_row ->> 'title', v_row ->> 'name', v_row ->> 'question', v_row ->> 'attendee_name',
                      v_row ->> 'prize_name', v_row ->> 'email', v_row ->> 'request', v_row ->> 'key', v_row ->> 'id'), 200),
        v_changed,
        v_old,
        v_new
    );
    RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.log_admin_change() FROM PUBLIC;

DO $$
DECLARE
    t TEXT;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'tenures', 'tenure_roles', 'divisions', 'sub_divisions', 'members', 'events', 'galleries', 'forms',
        'submissions', 'lucky_draws', 'event_rsvps', 'faqs', 'brand_assets', 'page_settings', 'daily_devotions',
        'worship_songs', 'easy_worship_schedules', 'admin_profiles', 'prayer_requests'
    ] LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_audit_%1$s ON public.%1$I', t);
        EXECUTE format('CREATE TRIGGER trg_audit_%1$s AFTER INSERT OR UPDATE OR DELETE ON public.%1$I FOR EACH ROW EXECUTE FUNCTION public.log_admin_change()', t);
    END LOOP;
END;
$$;

NOTIFY pgrst, 'reload schema';

-- ==============================================================================
-- HAK AKSES SERVICE ROLE (BACKUP & PEMULIHAN)
--
-- service_role adalah kunci server Supabase (melewati RLS) yang hanya dipakai skrip backup/restore;
-- kuncinya tidak pernah dikirim ke browser. Hak baca/tulis bawaannya hilang dari tabel public,
-- sehingga backup harian menghasilkan 0 baris. Dikembalikan di sini, termasuk untuk tabel baru.
-- Idempotent.
-- ==============================================================================

GRANT USAGE ON SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL ROUTINES IN SCHEMA public TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON ROUTINES TO service_role;

-- ==============================================================================
-- RENUNGAN TERJADWAL
--
-- Renungan bertanggal mendatang baru dapat dibaca publik pada tanggalnya (WIB), sehingga pengurus
-- dapat menyiapkan renungan beberapa hari lebih awal tanpa isinya bocor lewat API. Super admin
-- tetap melihat semuanya. Menggantikan kebijakan "Public read daily_devotions" (USING true).
-- Idempotent.
-- ==============================================================================

DROP POLICY IF EXISTS "Public read daily_devotions" ON public.daily_devotions;
CREATE POLICY "Public read daily_devotions" ON public.daily_devotions FOR SELECT
    USING (devotion_date <= (now() AT TIME ZONE 'Asia/Jakarta')::DATE OR public.is_super_admin());

NOTIFY pgrst, 'reload schema';

-- A division that still has sub-divisions cannot be deleted: the sub-divisions used to be removed
-- silently by ON DELETE CASCADE. Delete or move the sub-divisions first.
ALTER TABLE public.sub_divisions DROP CONSTRAINT IF EXISTS sub_divisions_division_id_fkey;
ALTER TABLE public.sub_divisions
  ADD CONSTRAINT sub_divisions_division_id_fkey
  FOREIGN KEY (division_id) REFERENCES public.divisions(id) ON DELETE RESTRICT;

-- ==============================================================================
-- updated_at diisi database (hanya saat baris benar-benar berubah) + indeks foreign key.
-- Sumber: supabase/migrations/20261207000000_touch_updated_at_and_fk_indexes.sql
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $fn$
BEGIN
    IF to_jsonb(NEW) - 'updated_at' IS DISTINCT FROM to_jsonb(OLD) - 'updated_at' THEN
        NEW.updated_at := now();
    ELSE
        NEW.updated_at := OLD.updated_at;
    END IF;
    RETURN NEW;
END;
$fn$;
REVOKE ALL ON FUNCTION public.touch_updated_at() FROM PUBLIC;

DO $do$
DECLARE r record;
BEGIN
    FOR r IN
        SELECT c.table_name
        FROM information_schema.columns c
        JOIN information_schema.tables t USING (table_schema, table_name)
        WHERE c.table_schema = 'public' AND c.column_name = 'updated_at' AND t.table_type = 'BASE TABLE'
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_touch_updated_at ON public.%I', r.table_name);
        EXECUTE format('CREATE TRIGGER trg_touch_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at()', r.table_name);
    END LOOP;
END $do$;

-- Covering indexes for foreign keys (Supabase performance advisor: unindexed_foreign_keys).
CREATE INDEX IF NOT EXISTS idx_admin_profiles_division_id ON public.admin_profiles (division_id);
CREATE INDEX IF NOT EXISTS idx_divisions_tenure_id ON public.divisions (tenure_id);
CREATE INDEX IF NOT EXISTS idx_easy_worship_schedules_event_id ON public.easy_worship_schedules (event_id);
CREATE INDEX IF NOT EXISTS idx_events_division_id ON public.events (division_id);
CREATE INDEX IF NOT EXISTS idx_forms_event_id ON public.forms (event_id);
CREATE INDEX IF NOT EXISTS idx_galleries_division_id ON public.galleries (division_id);
CREATE INDEX IF NOT EXISTS idx_galleries_tenure_id ON public.galleries (tenure_id);
CREATE INDEX IF NOT EXISTS idx_lucky_draws_form_id ON public.lucky_draws (form_id);
CREATE INDEX IF NOT EXISTS idx_lucky_draws_submission_id ON public.lucky_draws (submission_id);
CREATE INDEX IF NOT EXISTS idx_members_role_id ON public.members (role_id);
CREATE INDEX IF NOT EXISTS idx_tenure_roles_tenure_id ON public.tenure_roles (tenure_id);

-- ==============================================================================
-- Akun Pemilik dilindungi: tidak bisa dicabut/diturunkan; hanya Pemilik yang mencabut super admin lain.
-- Sumber: supabase/migrations/20261209000000_owner_protection.sql
-- ==============================================================================

ALTER TABLE public.admin_profiles ADD COLUMN IF NOT EXISTS is_owner BOOLEAN NOT NULL DEFAULT false;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'owner_must_be_super_admin') THEN
        ALTER TABLE public.admin_profiles
            ADD CONSTRAINT owner_must_be_super_admin CHECK (NOT is_owner OR role = 'super_admin');
    END IF;
END $$;

-- Paling banyak satu Pemilik
CREATE UNIQUE INDEX IF NOT EXISTS admin_profiles_single_owner ON public.admin_profiles ((true)) WHERE is_owner;

CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT EXISTS (SELECT 1 FROM public.admin_profiles WHERE user_id = (SELECT auth.uid()) AND is_owner);
$$;
REVOKE ALL ON FUNCTION public.is_owner() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_owner() TO authenticated;

CREATE OR REPLACE FUNCTION public.guard_admin_profiles()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
    -- Konsol SQL / service role / restore: tidak dibatasi
    IF (SELECT auth.uid()) IS NULL THEN
        IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
        RETURN NEW;
    END IF;

    IF TG_OP = 'INSERT' THEN
        IF NEW.is_owner THEN RAISE EXCEPTION 'OWNER_FLAG_LOCKED'; END IF;
        RETURN NEW;
    END IF;

    IF TG_OP = 'DELETE' THEN
        IF OLD.is_owner THEN RAISE EXCEPTION 'OWNER_PROTECTED'; END IF;
        IF OLD.role = 'super_admin' AND NOT public.is_owner() THEN RAISE EXCEPTION 'ONLY_OWNER_MANAGES_SUPER_ADMIN'; END IF;
        RETURN OLD;
    END IF;

    -- UPDATE
    IF NEW.is_owner IS DISTINCT FROM OLD.is_owner THEN
        RAISE EXCEPTION '%', CASE WHEN OLD.is_owner THEN 'OWNER_PROTECTED' ELSE 'OWNER_FLAG_LOCKED' END;
    END IF;
    IF OLD.is_owner AND NEW.role <> 'super_admin' THEN RAISE EXCEPTION 'OWNER_PROTECTED'; END IF;
    IF OLD.role = 'super_admin' AND NEW.role <> 'super_admin' AND NOT public.is_owner() THEN
        RAISE EXCEPTION 'ONLY_OWNER_MANAGES_SUPER_ADMIN';
    END IF;
    RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.guard_admin_profiles() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_admin_profiles ON public.admin_profiles;
CREATE TRIGGER trg_guard_admin_profiles
    BEFORE INSERT OR UPDATE OR DELETE ON public.admin_profiles
    FOR EACH ROW EXECUTE FUNCTION public.guard_admin_profiles();

-- Pemilik awal: super admin paling awal, hanya bila belum ada Pemilik
UPDATE public.admin_profiles SET is_owner = true
WHERE user_id = (
        SELECT user_id FROM public.admin_profiles
        WHERE role = 'super_admin'
        ORDER BY created_at NULLS LAST, user_id
        LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM public.admin_profiles WHERE is_owner);

-- ============================================================
-- 18 Des 2026: pengecualian undian + absen mandiri
-- ============================================================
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

-- Absen mandiri per acara (disetujui pemilik 18 Des 2026, perilaku sama di cnt-it-apd-web & bapekkris-web).
-- Panitia memasang satu QR di lokasi; peserta yang SUDAH terdaftar memindainya lalu mengetik NIP / ID
-- pendaftaran (formulir) atau nama lengkap / ID (RSVP), dan tercatat hadir.
--   * event_self_check_in: kode rahasia per acara. Tidak disimpan di events karena tabel itu bisa dibaca publik;
--     tabel ini tidak bisa dibaca langsung oleh siapa pun, hanya lewat fungsi di bawah.
--   * manage_self_check_in(): admin acara melihat, menyalakan, mematikan, atau mengganti kode QR.
--   * self_check_in_info() & self_check_in(): publik, butuh kode QR; hanya mencatat pada hari acara (WIB).
--     Tidak pernah mengembalikan nama, NIP, atau ID pendaftaran.
-- Aditif & idempoten; tidak menyentuh data lama.

CREATE TABLE IF NOT EXISTS public.event_self_check_in (
    id TEXT PRIMARY KEY REFERENCES public.events(id) ON DELETE CASCADE ON UPDATE CASCADE,
    token TEXT NOT NULL UNIQUE CHECK (char_length(token) BETWEEN 24 AND 64),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.event_self_check_in IS 'Kode QR absen mandiri per acara (id = events.id); hanya diakses lewat RPC';

ALTER TABLE public.event_self_check_in ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.event_self_check_in FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.event_self_check_in TO service_role;

DROP TRIGGER IF EXISTS trg_audit_event_self_check_in ON public.event_self_check_in;
CREATE TRIGGER trg_audit_event_self_check_in AFTER INSERT OR UPDATE OR DELETE ON public.event_self_check_in
    FOR EACH ROW EXECUTE FUNCTION public.log_admin_change();

-- p_action: 'get' | 'on' | 'off' | 'rotate' (kode baru; QR lama langsung tidak berlaku)
CREATE OR REPLACE FUNCTION public.manage_self_check_in(p_event_id TEXT, p_action TEXT DEFAULT 'get')
RETURNS TABLE (token TEXT, is_active BOOLEAN)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
    v_new TEXT := replace(gen_random_uuid()::TEXT, '-', '');
BEGIN
    IF NOT public.can_manage_event(p_event_id) THEN
        RAISE EXCEPTION 'NOT_AUTHORIZED';
    END IF;
    IF p_action = 'on' THEN
        INSERT INTO public.event_self_check_in AS c (id, token) VALUES (p_event_id, v_new)
        ON CONFLICT (id) DO UPDATE SET is_active = true, updated_at = now() WHERE NOT c.is_active;
    ELSIF p_action = 'off' THEN
        UPDATE public.event_self_check_in c SET is_active = false, updated_at = now() WHERE c.id = p_event_id AND c.is_active;
    ELSIF p_action = 'rotate' THEN
        UPDATE public.event_self_check_in c SET token = v_new, updated_at = now() WHERE c.id = p_event_id;
    ELSIF p_action IS DISTINCT FROM 'get' THEN
        RAISE EXCEPTION 'INVALID_PAYLOAD';
    END IF;
    RETURN QUERY SELECT c.token, c.is_active FROM public.event_self_check_in c WHERE c.id = p_event_id;
END;
$$;

-- state: 'open' | 'upcoming' | 'ended' | 'closed'; mode: 'form' | 'rsvp'. Tanpa baris = kode tidak dikenal.
-- key_labels = pertanyaan formulir yang jawabannya bisa dipakai untuk absen (mis. NIP).
CREATE OR REPLACE FUNCTION public.self_check_in_info(p_token TEXT)
RETURNS TABLE (event_title TEXT, event_start TEXT, event_end TEXT, event_location TEXT, state TEXT, mode TEXT, key_labels TEXT[])
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT e.title, e.start_date, e.end_date, coalesce(e.location, ''),
        CASE
            WHEN NOT c.is_active THEN 'closed'
            WHEN public.is_event_day_wib(e.id) THEN 'open'
            WHEN substring(e.start_date FROM '^\d{4}-\d{2}-\d{2}')::date > (now() AT TIME ZONE 'Asia/Jakarta')::date THEN 'upcoming'
            WHEN substring(e.start_date FROM '^\d{4}-\d{2}-\d{2}') IS NULL THEN 'closed'
            ELSE 'ended'
        END,
        CASE WHEN EXISTS (SELECT 1 FROM public.forms f WHERE f.event_id = e.id AND f.is_event_connected) THEN 'form' ELSE 'rsvp' END,
        coalesce((
            SELECT array_agg(DISTINCT fld->>'label')
            FROM public.forms f, jsonb_array_elements(f.fields) fld
            WHERE f.event_id = e.id AND f.is_event_connected
              AND (fld->>'isSearchIndex' = 'true' OR coalesce(fld->>'label', '') ~* '(\mnip\M|nomor induk)')
              AND coalesce(fld->>'label', '') <> ''
        ), '{}')
    FROM public.event_self_check_in c
    JOIN public.events e ON e.id = c.id
    WHERE c.token = btrim(coalesce(p_token, ''));
$$;

-- status: 'checked_in' | 'already' | 'not_found' | 'ambiguous' (nama RSVP yang sama lebih dari satu)
CREATE OR REPLACE FUNCTION public.self_check_in(p_token TEXT, p_code TEXT)
RETURNS TABLE (status TEXT, checked_in_at TIMESTAMPTZ)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
    v_event_id TEXT;
    v_active BOOLEAN;
    v_code TEXT := lower(regexp_replace(btrim(coalesce(p_code, '')), '\s+', ' ', 'g'));
    v_digits TEXT := regexp_replace(coalesce(p_code, ''), '\D', '', 'g');
    v_id TEXT;
    v_checked TIMESTAMPTZ;
    v_matches INT;
BEGIN
    SELECT c.id, c.is_active INTO v_event_id, v_active
    FROM public.event_self_check_in c WHERE c.token = btrim(coalesce(p_token, ''));
    IF NOT FOUND THEN
        RAISE EXCEPTION 'SELF_CHECK_IN_INVALID';
    END IF;
    IF NOT v_active THEN
        RAISE EXCEPTION 'SELF_CHECK_IN_CLOSED';
    END IF;
    IF NOT public.is_event_day_wib(v_event_id) THEN
        RAISE EXCEPTION 'SELF_CHECK_IN_NOT_TODAY';
    END IF;
    IF char_length(v_code) > 120 THEN
        RAISE EXCEPTION 'INVALID_PAYLOAD';
    END IF;
    IF char_length(v_code) < 3 THEN
        RETURN QUERY SELECT 'not_found'::TEXT, NULL::TIMESTAMPTZ;
        RETURN;
    END IF;

    -- 1. RSVP dengan ID
    SELECT r.id, r.checked_in_at INTO v_id, v_checked
    FROM public.event_rsvps r
    WHERE r.event_id = v_event_id AND lower(r.id) = v_code
    FOR UPDATE;

    -- 2. RSVP dengan nama lengkap, hanya bila acara tidak memakai formulir
    IF v_id IS NULL AND NOT EXISTS (SELECT 1 FROM public.forms f WHERE f.event_id = v_event_id AND f.is_event_connected) THEN
        SELECT count(*) INTO v_matches FROM public.event_rsvps r
        WHERE r.event_id = v_event_id AND lower(regexp_replace(btrim(r.attendee_name), '\s+', ' ', 'g')) = v_code;
        IF v_matches > 1 THEN
            RETURN QUERY SELECT 'ambiguous'::TEXT, NULL::TIMESTAMPTZ;
            RETURN;
        END IF;
        SELECT r.id, r.checked_in_at INTO v_id, v_checked
        FROM public.event_rsvps r
        WHERE r.event_id = v_event_id AND lower(regexp_replace(btrim(r.attendee_name), '\s+', ' ', 'g')) = v_code
        FOR UPDATE;
    END IF;
    IF v_id IS NOT NULL THEN
        IF v_checked IS NOT NULL THEN
            RETURN QUERY SELECT 'already'::TEXT, v_checked;
            RETURN;
        END IF;
        UPDATE public.event_rsvps SET checked_in_at = now(), updated_at = now()
        WHERE id = v_id RETURNING event_rsvps.checked_in_at INTO v_checked;
        RETURN QUERY SELECT 'checked_in'::TEXT, v_checked;
        RETURN;
    END IF;

    -- 3. Pendaftaran formulir: ID, kolom indeks pencarian, atau NIP (aturan sama dengan check_in_registration)
    SELECT s.id, s.checked_in_at INTO v_id, v_checked
    FROM public.submissions s
    JOIN public.forms f ON f.id = s.form_id
    WHERE f.event_id = v_event_id AND f.is_event_connected
      AND s.status NOT IN ('Rejected', 'Ditolak')
      AND (
        lower(s.id) = v_code
        OR EXISTS (
            SELECT 1 FROM jsonb_array_elements(f.fields) fld
            WHERE (fld->>'isSearchIndex' = 'true' OR coalesce(fld->>'label', '') ~* '(\mnip\M|nomor induk)')
              AND (
                lower(regexp_replace(btrim(s.data->>(fld->>'id')), '\s+', ' ', 'g')) = v_code
                OR (char_length(v_digits) >= 4 AND regexp_replace(s.data->>(fld->>'id'), '\D', '', 'g') = v_digits)
              )
        )
      )
    ORDER BY s.created_at
    LIMIT 1
    FOR UPDATE OF s;
    IF v_id IS NULL THEN
        RETURN QUERY SELECT 'not_found'::TEXT, NULL::TIMESTAMPTZ;
        RETURN;
    END IF;
    IF v_checked IS NOT NULL THEN
        RETURN QUERY SELECT 'already'::TEXT, v_checked;
        RETURN;
    END IF;
    UPDATE public.submissions SET checked_in_at = now(), updated_at = now()
    WHERE id = v_id RETURNING submissions.checked_in_at INTO v_checked;
    RETURN QUERY SELECT 'checked_in'::TEXT, v_checked;
END;
$$;

-- Check-in oleh panitia disamakan dengan cnt-it-apd-web: pertanyaan berlabel NIP ikut dicocokkan walaupun
-- tidak ditandai sebagai indeks pencarian.
CREATE OR REPLACE FUNCTION public.check_in_registration(p_event_id TEXT, p_code TEXT)
RETURNS TABLE (status TEXT, kind TEXT, registration_id TEXT, checked_in_at TIMESTAMPTZ)
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
    v_code TEXT := btrim(coalesce(p_code, ''));
    v_code_lower TEXT := lower(btrim(coalesce(p_code, '')));
    v_digits TEXT := regexp_replace(coalesce(p_code, ''), '\D', '', 'g');
    v_id TEXT;
    v_checked TIMESTAMPTZ;
BEGIN
    IF NOT public.can_manage_event(p_event_id) THEN
        RAISE EXCEPTION 'NOT_AUTHORIZED';
    END IF;
    IF char_length(v_code) < 3 THEN
        RETURN QUERY SELECT 'not_found'::TEXT, NULL::TEXT, NULL::TEXT, NULL::TIMESTAMPTZ;
        RETURN;
    END IF;

    -- 1. RSVP langsung ke acara ini
    SELECT r.id, r.checked_in_at INTO v_id, v_checked
    FROM public.event_rsvps r
    WHERE r.event_id = p_event_id AND lower(r.id) = v_code_lower
    FOR UPDATE;
    IF FOUND THEN
        IF v_checked IS NOT NULL THEN
            RETURN QUERY SELECT 'already'::TEXT, 'rsvp'::TEXT, v_id, v_checked;
            RETURN;
        END IF;
        UPDATE public.event_rsvps SET checked_in_at = now(), updated_at = now()
        WHERE id = v_id RETURNING event_rsvps.checked_in_at INTO v_checked;
        RETURN QUERY SELECT 'checked_in'::TEXT, 'rsvp'::TEXT, v_id, v_checked;
        RETURN;
    END IF;

    -- 2. Pendaftaran lewat formulir yang terhubung ke acara: cocok ID, kolom indeks pencarian, atau NIP
    SELECT s.id, s.checked_in_at INTO v_id, v_checked
    FROM public.submissions s
    JOIN public.forms f ON f.id = s.form_id
    WHERE f.event_id = p_event_id AND f.is_event_connected
      AND s.status NOT IN ('Rejected', 'Ditolak')
      AND (
        lower(s.id) = v_code_lower
        OR EXISTS (
            SELECT 1 FROM jsonb_array_elements(f.fields) fld
            WHERE (fld->>'isSearchIndex' = 'true' OR coalesce(fld->>'label', '') ~* '(\mnip\M|nomor induk)')
              AND (
                lower(btrim(s.data->>(fld->>'id'))) = v_code_lower
                OR (char_length(v_digits) >= 4 AND regexp_replace(s.data->>(fld->>'id'), '\D', '', 'g') = v_digits)
              )
        )
      )
    ORDER BY s.created_at
    LIMIT 1
    FOR UPDATE OF s;
    IF FOUND THEN
        IF v_checked IS NOT NULL THEN
            RETURN QUERY SELECT 'already'::TEXT, 'submission'::TEXT, v_id, v_checked;
            RETURN;
        END IF;
        UPDATE public.submissions SET checked_in_at = now(), updated_at = now()
        WHERE id = v_id RETURNING submissions.checked_in_at INTO v_checked;
        RETURN QUERY SELECT 'checked_in'::TEXT, 'submission'::TEXT, v_id, v_checked;
        RETURN;
    END IF;

    RETURN QUERY SELECT 'not_found'::TEXT, NULL::TEXT, NULL::TEXT, NULL::TIMESTAMPTZ;
END;
$$;

REVOKE ALL ON FUNCTION public.manage_self_check_in(TEXT, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.self_check_in_info(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.self_check_in(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.manage_self_check_in(TEXT, TEXT) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.self_check_in_info(TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.self_check_in(TEXT, TEXT) TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

-- Rollback manual (bila diperlukan): DROP FUNCTION self_check_in(TEXT, TEXT), self_check_in_info(TEXT),
-- manage_self_check_in(TEXT, TEXT); DROP TABLE public.event_self_check_in;

-- Pilihan ketiga untuk absen otomatis per formulir (diminta & disetujui pemilik 18 Des 2026; sama di cnt-it-apd-web dan bapekkris-web):
--   * mati                      : auto_check_in = false
--   * hanya di hari acara       : auto_check_in = true (perilaku lama)
--   * kapan pun mendaftar       : auto_check_in = true DAN auto_check_in_anytime = true
-- Selebihnya submit_form sama dengan versi sebelumnya. Tidak mengubah data pendaftar yang sudah ada. Aditif & idempoten.

ALTER TABLE public.forms ADD COLUMN IF NOT EXISTS auto_check_in_anytime BOOLEAN NOT NULL DEFAULT false;

-- Target jumlah peserta yang hadir (angka, opsional), ditampilkan di statistik acara
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS attendance_target INTEGER;
ALTER TABLE public.events DROP CONSTRAINT IF EXISTS events_attendance_target_check;
ALTER TABLE public.events ADD CONSTRAINT events_attendance_target_check CHECK (attendance_target IS NULL OR attendance_target > 0);

CREATE OR REPLACE FUNCTION public.submit_form(p_form_id TEXT, p_data JSONB, p_files JSONB DEFAULT '{}'::jsonb)
RETURNS TEXT LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_form public.forms%ROWTYPE;
    v_deadline TIMESTAMPTZ;
    v_count INT;
    v_field JSONB;
    v_value TEXT;
    v_id TEXT := 'sub-' || gen_random_uuid()::TEXT;
    v_checked_in TIMESTAMPTZ;
BEGIN
    IF p_data IS NULL OR jsonb_typeof(p_data) <> 'object' THEN
        RAISE EXCEPTION 'INVALID_PAYLOAD';
    END IF;
    IF octet_length(p_data::TEXT) > 50000 OR octet_length(coalesce(p_files, '{}'::jsonb)::TEXT) > 20000 THEN
        RAISE EXCEPTION 'PAYLOAD_TOO_LARGE';
    END IF;

    SELECT * INTO v_form FROM public.forms WHERE id = p_form_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'FORM_NOT_FOUND';
    END IF;
    IF v_form.is_open IS FALSE THEN
        RAISE EXCEPTION 'FORM_CLOSED';
    END IF;

    v_deadline := public.parse_wib_deadline(v_form.deadline);
    IF v_deadline IS NOT NULL AND now() > v_deadline THEN
        RAISE EXCEPTION 'FORM_DEADLINE_PASSED';
    END IF;

    IF v_form.is_limited AND v_form.max_quota > 0 THEN
        SELECT count(*) INTO v_count
        FROM public.submissions
        WHERE form_id = p_form_id AND status NOT IN ('Rejected', 'Ditolak');
        IF v_count >= v_form.max_quota THEN
            RAISE EXCEPTION 'FORM_QUOTA_FULL';
        END IF;
    END IF;

    FOR v_field IN SELECT * FROM jsonb_array_elements(v_form.fields) LOOP
        IF v_field->>'isUnique' = 'true' THEN
            v_value := lower(btrim(p_data->>(v_field->>'id')));
            IF v_value IS NOT NULL AND v_value <> '' AND EXISTS (
                SELECT 1 FROM public.submissions s
                WHERE s.form_id = p_form_id AND lower(btrim(s.data->>(v_field->>'id'))) = v_value
            ) THEN
                RAISE EXCEPTION 'FORM_DUPLICATE:%', v_field->>'id';
            END IF;
        END IF;
    END LOOP;

    -- Auto check-in for the connected event: on the event day (WIB), or at any time when the form says so
    IF v_form.auto_check_in AND v_form.is_event_connected AND v_form.event_id IS NOT NULL
       AND (v_form.auto_check_in_anytime OR public.is_event_day_wib(v_form.event_id)) THEN
        v_checked_in := now();
    END IF;

    INSERT INTO public.submissions (id, form_id, data, files, status, admin_notes, checked_in_at)
    VALUES (v_id, p_form_id, p_data, coalesce(p_files, '{}'::jsonb), 'Submitted', '', v_checked_in);

    RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_form(TEXT, JSONB, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_form(TEXT, JSONB, JSONB) TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

-- ==============================================================================
-- E-sertifikat acara (pilihan tanda tangan + verifikasi)
-- Sumber: supabase/migrations/20261218030000_event_certificates.sql
-- ==============================================================================

-- E-sertifikat acara (sama dengan cnt-it-apd-web, disetujui pemilik 18 Des 2026). Aditif & idempoten; data lama tidak berubah.
--   * events.certificate_enabled (bawaan mati), nama & jabatan penanda tangan.
--   * events.certificate_with_signature / certificate_signature_url: pilihan per acara
--       - pakai tanda tangan, gambar diunggah : gambar dicetak di atas garis
--       - pakai tanda tangan, tanpa gambar    : garis kosong untuk ditandatangani manual
--       - tanpa tanda tangan                  : tanpa garis; keaslian dibuktikan QR verifikasi
--   * get_certificate(): publik, berdasarkan ID pendaftaran (sub-… / rsvp-…, UUID acak = kunci). Nama dan data
--     sertifikat hanya dikembalikan bila peserta sudah tercatat hadir DAN sertifikat acara diaktifkan.

ALTER TABLE public.events
    ADD COLUMN IF NOT EXISTS certificate_enabled BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS certificate_signer_name TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS certificate_signer_title TEXT NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS certificate_with_signature BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS certificate_signature_url TEXT NOT NULL DEFAULT '';

-- Nama peserta dari isian: kolom berlabel nama/name, selain itu kolom pertama yang bukan berkas.
-- Isian lama disimpan dengan kunci label, yang baru dengan kunci id.
CREATE OR REPLACE FUNCTION public.submission_participant_name(p_form public.forms, p_data JSONB)
RETURNS TEXT LANGUAGE sql IMMUTABLE SET search_path = public AS $$
    SELECT coalesce((
        SELECT coalesce(nullif(btrim(p_data->>(fld->>'id')), ''), nullif(btrim(p_data->>(fld->>'label')), ''))
        FROM jsonb_array_elements(coalesce(p_form.fields, '[]'::jsonb)) WITH ORDINALITY AS t(fld, ord)
        WHERE coalesce(fld->>'type', '') <> 'file'
        ORDER BY (coalesce(fld->>'label', '') ~* '(nama|name)') DESC, ord
        LIMIT 1
    ), 'Peserta');
$$;

-- status: 'issued' | 'not_checked_in' | 'not_enabled' | (tanpa baris = ID tidak dikenal)
DROP FUNCTION IF EXISTS public.get_certificate(TEXT);
CREATE FUNCTION public.get_certificate(p_registration_id TEXT)
RETURNS TABLE (
    status TEXT, registration_id TEXT, participant_name TEXT, event_id TEXT, event_title TEXT, event_start TEXT, event_end TEXT,
    event_location TEXT, checked_in_at TIMESTAMPTZ, signer_name TEXT, signer_title TEXT,
    with_signature BOOLEAN, signature_url TEXT
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
#variable_conflict use_column
DECLARE
    v_id TEXT := btrim(coalesce(p_registration_id, ''));
    v_event public.events%ROWTYPE;
    v_event_id TEXT;
    v_name TEXT;
    v_checked TIMESTAMPTZ;
BEGIN
    IF char_length(v_id) NOT BETWEEN 8 AND 80 THEN
        RETURN;
    END IF;
    IF v_id LIKE 'rsvp-%' THEN
        SELECT r.event_id, r.attendee_name, r.checked_in_at INTO v_event_id, v_name, v_checked
        FROM public.event_rsvps r WHERE r.id = v_id;
    ELSE
        SELECT f.event_id, public.submission_participant_name(f, s.data), s.checked_in_at INTO v_event_id, v_name, v_checked
        FROM public.submissions s JOIN public.forms f ON f.id = s.form_id
        WHERE s.id = v_id AND f.is_event_connected AND s.status NOT IN ('Rejected', 'Ditolak');
    END IF;
    IF v_event_id IS NULL THEN
        RETURN;
    END IF;
    SELECT * INTO v_event FROM public.events WHERE id = v_event_id;
    IF NOT FOUND THEN
        RETURN;
    END IF;

    IF NOT v_event.certificate_enabled THEN
        RETURN QUERY SELECT 'not_enabled'::TEXT, v_id, NULL::TEXT, v_event.id, v_event.title, NULL::TEXT, NULL::TEXT, NULL::TEXT, NULL::TIMESTAMPTZ, NULL::TEXT, NULL::TEXT, NULL::BOOLEAN, NULL::TEXT;
    ELSIF v_checked IS NULL THEN
        RETURN QUERY SELECT 'not_checked_in'::TEXT, v_id, NULL::TEXT, v_event.id, v_event.title, NULL::TEXT, NULL::TEXT, NULL::TEXT, NULL::TIMESTAMPTZ, NULL::TEXT, NULL::TEXT, NULL::BOOLEAN, NULL::TEXT;
    ELSE
        RETURN QUERY SELECT 'issued'::TEXT, v_id, btrim(v_name), v_event.id, v_event.title, v_event.start_date, v_event.end_date,
            coalesce(v_event.location, ''), v_checked, v_event.certificate_signer_name, v_event.certificate_signer_title,
            v_event.certificate_with_signature, CASE WHEN v_event.certificate_with_signature THEN v_event.certificate_signature_url ELSE '' END;
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.submission_participant_name(public.forms, JSONB) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_certificate(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submission_participant_name(public.forms, JSONB) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_certificate(TEXT) TO anon, authenticated, service_role;

NOTIFY pgrst, 'reload schema';

-- ==============================================================================
-- Pulse survey anonim
-- Sumber: supabase/migrations/20261218040000_pulse_survey.sql
-- ==============================================================================

-- Pulse survey (sama dengan cnt-it-apd-web, disetujui pemilik 18 Des 2026). Aditif & idempoten.
--   * pulse_surveys: survei yang dibuat super admin. Pengunjung hanya melihat survei yang dibuka.
--   * pulse_responses: jawaban anonim (skor 0–10, komentar opsional, divisi opsional). Tidak menyimpan nama,
--     email, IP, atau ID perangkat mentah: respondent_key = SHA-256(survei + ID perangkat acak dari browser),
--     hanya untuk mencegah satu perangkat menjawab dua kali, dan tidak bisa dibaca dari klien (grant per kolom).
--   * submit_pulse(): satu-satunya jalan menulis jawaban (survei dibuka & belum lewat tenggat; batas seluruh
--     situs 300 jawaban / 10 menit). Tidak ada batas per IP: pengunjung di satu jaringan berbagi IP.
--   * Hanya super admin yang membaca jawaban; dashboard menyamarkan divisi dengan < 5 jawaban.

CREATE TABLE IF NOT EXISTS public.pulse_surveys (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 140),
    question TEXT NOT NULL CHECK (char_length(btrim(question)) BETWEEN 10 AND 300),
    comment_prompt TEXT NOT NULL DEFAULT 'Apa alasan utama di balik skor Anda?' CHECK (char_length(comment_prompt) <= 200),
    is_open BOOLEAN NOT NULL DEFAULT false,
    closes_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pulse_responses (
    id BIGSERIAL PRIMARY KEY,
    survey_id TEXT NOT NULL REFERENCES public.pulse_surveys(id) ON DELETE CASCADE,
    score SMALLINT NOT NULL CHECK (score BETWEEN 0 AND 10),
    comment TEXT NOT NULL DEFAULT '' CHECK (char_length(comment) <= 1000),
    division_id TEXT REFERENCES public.divisions(id) ON DELETE SET NULL,
    respondent_key TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (survey_id, respondent_key)
);
CREATE INDEX IF NOT EXISTS idx_pulse_responses_survey ON public.pulse_responses (survey_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pulse_responses_time ON public.pulse_responses (created_at);
CREATE INDEX IF NOT EXISTS idx_pulse_responses_division_id ON public.pulse_responses (division_id);

ALTER TABLE public.pulse_surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pulse_responses ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.pulse_surveys FROM anon, authenticated;
GRANT SELECT ON public.pulse_surveys TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.pulse_surveys TO authenticated;
GRANT ALL ON public.pulse_surveys TO service_role;

REVOKE ALL ON public.pulse_responses FROM anon, authenticated;
REVOKE ALL ON SEQUENCE public.pulse_responses_id_seq FROM anon, authenticated;
-- Per kolom: respondent_key tidak ikut
GRANT SELECT (id, survey_id, score, comment, division_id, created_at) ON public.pulse_responses TO authenticated;
GRANT ALL ON public.pulse_responses TO service_role;
GRANT ALL ON SEQUENCE public.pulse_responses_id_seq TO service_role;

DROP POLICY IF EXISTS "Public read open pulse surveys" ON public.pulse_surveys;
CREATE POLICY "Public read open pulse surveys" ON public.pulse_surveys FOR SELECT USING (is_open OR public.is_super_admin());
DROP POLICY IF EXISTS "Super admin insert pulse surveys" ON public.pulse_surveys;
CREATE POLICY "Super admin insert pulse surveys" ON public.pulse_surveys FOR INSERT TO authenticated WITH CHECK (public.is_super_admin());
DROP POLICY IF EXISTS "Super admin update pulse surveys" ON public.pulse_surveys;
CREATE POLICY "Super admin update pulse surveys" ON public.pulse_surveys FOR UPDATE TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
DROP POLICY IF EXISTS "Super admin delete pulse surveys" ON public.pulse_surveys;
CREATE POLICY "Super admin delete pulse surveys" ON public.pulse_surveys FOR DELETE TO authenticated USING (public.is_super_admin());

DROP POLICY IF EXISTS "Super admin read pulse responses" ON public.pulse_responses;
CREATE POLICY "Super admin read pulse responses" ON public.pulse_responses FOR SELECT TO authenticated USING (public.is_super_admin());

CREATE OR REPLACE FUNCTION public.submit_pulse(p_survey_id TEXT, p_score INT, p_comment TEXT, p_division_id TEXT, p_device_id TEXT)
RETURNS TEXT LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = public AS $$
DECLARE
    v_survey public.pulse_surveys%ROWTYPE;
    v_key TEXT;
    v_division TEXT := nullif(btrim(coalesce(p_division_id, '')), '');
    v_rows INT;
BEGIN
    IF p_score IS NULL OR p_score NOT BETWEEN 0 AND 10
       OR char_length(coalesce(p_device_id, '')) NOT BETWEEN 8 AND 64
       OR char_length(coalesce(p_comment, '')) > 1000 THEN
        RAISE EXCEPTION 'INVALID_PAYLOAD';
    END IF;
    SELECT * INTO v_survey FROM public.pulse_surveys WHERE id = p_survey_id;
    IF NOT FOUND OR NOT v_survey.is_open OR (v_survey.closes_at IS NOT NULL AND v_survey.closes_at <= now()) THEN
        RAISE EXCEPTION 'SURVEY_CLOSED';
    END IF;
    IF v_division IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.divisions WHERE id = v_division) THEN
        v_division := NULL;
    END IF;
    IF (SELECT count(*) FROM public.pulse_responses WHERE created_at > now() - INTERVAL '10 minutes') >= 300 THEN
        RAISE EXCEPTION 'RATE_LIMITED';
    END IF;

    v_key := encode(sha256(convert_to(p_survey_id || '|' || p_device_id, 'UTF8')), 'hex');
    INSERT INTO public.pulse_responses (survey_id, score, comment, division_id, respondent_key)
    VALUES (p_survey_id, p_score, btrim(coalesce(p_comment, '')), v_division, v_key)
    ON CONFLICT (survey_id, respondent_key) DO NOTHING;
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    IF v_rows = 0 THEN
        RAISE EXCEPTION 'ALREADY_RESPONDED';
    END IF;
    RETURN 'ok';
END;
$$;
REVOKE ALL ON FUNCTION public.submit_pulse(TEXT, INT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_pulse(TEXT, INT, TEXT, TEXT, TEXT) TO anon, authenticated, service_role;

-- Perubahan survei oleh admin masuk log aktivitas; updated_at diisi database
DROP TRIGGER IF EXISTS trg_audit_pulse_surveys ON public.pulse_surveys;
CREATE TRIGGER trg_audit_pulse_surveys AFTER INSERT OR UPDATE OR DELETE ON public.pulse_surveys
    FOR EACH ROW EXECUTE FUNCTION public.log_admin_change();
DROP TRIGGER IF EXISTS trg_touch_updated_at ON public.pulse_surveys;
CREATE TRIGGER trg_touch_updated_at BEFORE UPDATE ON public.pulse_surveys
    FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

NOTIFY pgrst, 'reload schema';

-- ==============================================================================
-- Sertifikat kepengurusan & sertifikat custom (sama di cnt-it-apd-web dan bapekkris-web, disetujui pemilik
-- 18 Des 2026). Aditif & idempoten; tidak menyentuh data lama.
--   * certificates: satu baris per penerima, isinya disalin saat terbit. Data pengurus boleh diganti atau dihapus,
--     sertifikat lama tetap sama.
--   * Isi terkunci: klien hanya diberi izin UPDATE kolom revoked_at (cabut / batalkan pencabutan).
--     Yang boleh dihapus hanya sertifikat yang sudah dicabut.
--   * Hanya super admin yang menerbitkan dan melihat daftar. Publik hanya lewat get_issued_certificate() dengan
--     ID acak (crt-<uuid>), yaitu isi QR/tautan sertifikat. Sertifikat yang dicabut tidak mengembalikan nama.

CREATE TABLE IF NOT EXISTS public.certificates (
    id TEXT PRIMARY KEY CHECK (id ~ '^crt-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'),
    batch_id TEXT NOT NULL CHECK (char_length(batch_id) BETWEEN 8 AND 60),
    kind TEXT NOT NULL CHECK (kind IN ('tenure', 'custom')),
    tenure_id TEXT REFERENCES public.tenures(id) ON DELETE SET NULL,
    title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 3 AND 120),
    heading TEXT NOT NULL CHECK (char_length(btrim(heading)) BETWEEN 3 AND 60),
    intro TEXT NOT NULL DEFAULT '' CHECK (char_length(intro) <= 80),
    recipient_name TEXT NOT NULL CHECK (char_length(btrim(recipient_name)) BETWEEN 2 AND 80),
    opening TEXT NOT NULL DEFAULT '' CHECK (char_length(opening) <= 120),
    highlight TEXT NOT NULL DEFAULT '' CHECK (char_length(highlight) <= 140),
    closing TEXT NOT NULL DEFAULT '' CHECK (char_length(closing) <= 180),
    date_line TEXT NOT NULL DEFAULT '' CHECK (char_length(date_line) <= 80),
    with_signature BOOLEAN NOT NULL DEFAULT true,
    signers JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(signers) = 'array' AND jsonb_array_length(signers) BETWEEN 1 AND 2),
    sort_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    revoked_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_certificates_batch ON public.certificates (created_at DESC, batch_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_certificates_tenure_id ON public.certificates (tenure_id);

ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.certificates FROM anon, authenticated;
GRANT SELECT, DELETE ON public.certificates TO authenticated;
GRANT INSERT (id, batch_id, kind, tenure_id, title, heading, intro, recipient_name, opening, highlight, closing, date_line, with_signature, signers, sort_order)
    ON public.certificates TO authenticated;
GRANT UPDATE (revoked_at) ON public.certificates TO authenticated;
GRANT ALL ON public.certificates TO service_role;

DROP POLICY IF EXISTS "Super admin read certificates" ON public.certificates;
CREATE POLICY "Super admin read certificates" ON public.certificates FOR SELECT TO authenticated USING ((SELECT public.is_super_admin()));
DROP POLICY IF EXISTS "Super admin issue certificates" ON public.certificates;
CREATE POLICY "Super admin issue certificates" ON public.certificates FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_super_admin()));
DROP POLICY IF EXISTS "Super admin revoke certificates" ON public.certificates;
CREATE POLICY "Super admin revoke certificates" ON public.certificates FOR UPDATE TO authenticated
    USING ((SELECT public.is_super_admin())) WITH CHECK ((SELECT public.is_super_admin()));
DROP POLICY IF EXISTS "Super admin delete revoked certificates" ON public.certificates;
CREATE POLICY "Super admin delete revoked certificates" ON public.certificates FOR DELETE TO authenticated
    USING (revoked_at IS NOT NULL AND (SELECT public.is_super_admin()));

-- status: 'issued' | 'revoked' | (tanpa baris = ID tidak dikenal)
CREATE OR REPLACE FUNCTION public.get_issued_certificate(p_id TEXT)
RETURNS TABLE (
    status TEXT, id TEXT, title TEXT, heading TEXT, intro TEXT, recipient_name TEXT, opening TEXT, highlight TEXT, closing TEXT,
    date_line TEXT, with_signature BOOLEAN, signers JSONB, created_at TIMESTAMPTZ
)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
    SELECT 'issued', c.id, c.title, c.heading, c.intro, c.recipient_name, c.opening, c.highlight, c.closing, c.date_line, c.with_signature, c.signers, c.created_at
    FROM public.certificates c WHERE c.id = btrim(coalesce(p_id, '')) AND c.revoked_at IS NULL
    UNION ALL
    SELECT 'revoked', c.id, '', '', '', '', '', '', '', '', false, '[]'::jsonb, NULL
    FROM public.certificates c WHERE c.id = btrim(coalesce(p_id, '')) AND c.revoked_at IS NOT NULL;
$$;
REVOKE ALL ON FUNCTION public.get_issued_certificate(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_issued_certificate(TEXT) TO anon, authenticated, service_role;

-- Penerbitan, pencabutan, dan penghapusan masuk log aktivitas admin
DROP TRIGGER IF EXISTS trg_audit_certificates ON public.certificates;
CREATE TRIGGER trg_audit_certificates AFTER INSERT OR UPDATE OR DELETE ON public.certificates
    FOR EACH ROW EXECUTE FUNCTION public.log_admin_change();

NOTIFY pgrst, 'reload schema';

-- Rollback manual (hanya bila disetujui): DROP FUNCTION public.get_issued_certificate(TEXT); DROP TABLE public.certificates;
