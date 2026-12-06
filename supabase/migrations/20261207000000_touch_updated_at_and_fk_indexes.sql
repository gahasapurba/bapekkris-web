-- updated_at is stamped by the database instead of the browser, and only when a row really changes.
-- Before: every mapper wrote updated_at = browser clock on each save, so a restore or a save
-- with no edits marked rows as "baru diubah", and pray_for_request (prayed_count + 1) never
-- touched it. Same pattern as cnt-it-apd-web 20261204020000, plus: a no-op update keeps the
-- old timestamp instead of the browser one.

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

-- auth.uid() evaluated once per query, not per row (advisor: auth_rls_initplan).
ALTER POLICY "Read admin_profiles" ON public.admin_profiles
    USING (user_id = (SELECT auth.uid()) OR public.is_super_admin());
