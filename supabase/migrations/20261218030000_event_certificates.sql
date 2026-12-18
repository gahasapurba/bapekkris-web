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
