-- ============================================================================
-- Devashish Perfumery House — Neon PostgreSQL Defense-in-Depth RLS Policies
-- Apply after `prisma db push` / `prisma migrate deploy`:
--   psql "$DIRECT_URL" -f apps/api/prisma/rls_policies.sql
--
-- Note:
--   1. The Cloudflare Worker + Hono backend enforces Layer 1 & Layer 2 guards
--      (Better Auth session, RBAC role check, active enrollment + package tier)
--      AND sets transaction-local claims (`app.current_user_id`, `app.current_role`)
--      when executing RLS-scoped queries via a restricted DB role.
--   2. Enabling RLS on all domain tables prevents accidental public exposure if
--      a read-only or PostgREST/Data API role is attached to Neon.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.app_current_user_id() RETURNS uuid
LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid;
$$;

CREATE OR REPLACE FUNCTION public.app_is_admin() RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT COALESCE(current_setting('app.current_role', true), '') IN ('admin', 'super_admin');
$$;

CREATE OR REPLACE FUNCTION public.app_has_active_enrollment(p_user_id uuid) RETURNS boolean
LANGUAGE sql STABLE AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.enrollments e
    WHERE e.user_id = p_user_id
      AND e.status = 'active'
      AND (e.expires_at IS NULL OR e.expires_at > NOW())
  );
$$;

-- Enable RLS across all Better Auth & Domain tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.homepage_sections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.navigation_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cms_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.package_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.consultation_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Public Catalog & CMS Read Policies
DROP POLICY IF EXISTS public_read_site_settings ON public.site_settings;
CREATE POLICY public_read_site_settings ON public.site_settings FOR SELECT USING (true);

DROP POLICY IF EXISTS public_read_nav ON public.navigation_items;
CREATE POLICY public_read_nav ON public.navigation_items FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS public_read_cms_pages ON public.cms_pages;
CREATE POLICY public_read_cms_pages ON public.cms_pages FOR SELECT USING (is_published = true);

DROP POLICY IF EXISTS public_read_homepage ON public.homepage_sections;
CREATE POLICY public_read_homepage ON public.homepage_sections FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS public_read_testimonials ON public.testimonials;
CREATE POLICY public_read_testimonials ON public.testimonials FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS public_read_gallery ON public.gallery_items;
CREATE POLICY public_read_gallery ON public.gallery_items FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS public_read_categories ON public.categories;
CREATE POLICY public_read_categories ON public.categories FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS public_read_products ON public.products;
CREATE POLICY public_read_products ON public.products FOR SELECT USING (status = 'published');

DROP POLICY IF EXISTS public_read_packages ON public.packages;
CREATE POLICY public_read_packages ON public.packages FOR SELECT USING (is_active = true);

-- Strictly Locked Payment-Gated LMS Policies
DROP POLICY IF EXISTS enrolled_read_modules ON public.modules;
CREATE POLICY enrolled_read_modules ON public.modules
  FOR SELECT USING (
    public.app_is_admin() OR (
      is_active = true AND EXISTS (
        SELECT 1
        FROM public.enrollments e
        JOIN public.package_modules pm ON pm.package_id = e.package_id
        WHERE e.user_id = public.app_current_user_id()
          AND e.status = 'active'
          AND (e.expires_at IS NULL OR e.expires_at > NOW())
          AND pm.module_id = modules.id
      )
    )
  );

DROP POLICY IF EXISTS enrolled_read_lessons ON public.lessons;
CREATE POLICY enrolled_read_lessons ON public.lessons
  FOR SELECT USING (
    public.app_is_admin() OR (
      is_published = true AND EXISTS (
        SELECT 1
        FROM public.enrollments e
        JOIN public.package_modules pm ON pm.package_id = e.package_id
        WHERE e.user_id = public.app_current_user_id()
          AND e.status = 'active'
          AND (e.expires_at IS NULL OR e.expires_at > NOW())
          AND pm.module_id = lessons.module_id
      )
    )
  );

DROP POLICY IF EXISTS enrolled_read_lesson_resources ON public.lesson_resources;
CREATE POLICY enrolled_read_lesson_resources ON public.lesson_resources
  FOR SELECT USING (
    public.app_is_admin() OR EXISTS (
      SELECT 1
      FROM public.lessons l
      JOIN public.package_modules pm ON pm.module_id = l.module_id
      JOIN public.enrollments e ON e.package_id = pm.package_id
      WHERE l.id = lesson_resources.lesson_id
        AND l.is_published = true
        AND e.user_id = public.app_current_user_id()
        AND e.status = 'active'
        AND (e.expires_at IS NULL OR e.expires_at > NOW())
    )
  );

DROP POLICY IF EXISTS enrolled_read_suppliers ON public.supplier_resources;
CREATE POLICY enrolled_read_suppliers ON public.supplier_resources
  FOR SELECT USING (
    public.app_is_admin() OR (
      is_active = true AND public.app_has_active_enrollment(public.app_current_user_id())
    )
  );

DROP POLICY IF EXISTS enrolled_read_live_classes ON public.live_classes;
CREATE POLICY enrolled_read_live_classes ON public.live_classes
  FOR SELECT USING (
    public.app_is_admin() OR (
      is_active = true AND (
        package_id IS NULL AND public.app_has_active_enrollment(public.app_current_user_id())
        OR EXISTS (
          SELECT 1 FROM public.enrollments e
          WHERE e.user_id = public.app_current_user_id()
            AND e.package_id = live_classes.package_id
            AND e.status = 'active'
            AND (e.expires_at IS NULL OR e.expires_at > NOW())
        )
      )
    )
  );

-- Student Self-Owned Rows
DROP POLICY IF EXISTS owner_read_payments ON public.payments;
CREATE POLICY owner_read_payments ON public.payments
  FOR SELECT USING (public.app_is_admin() OR user_id = public.app_current_user_id());

DROP POLICY IF EXISTS owner_read_enrollments ON public.enrollments;
CREATE POLICY owner_read_enrollments ON public.enrollments
  FOR SELECT USING (public.app_is_admin() OR user_id = public.app_current_user_id());

DROP POLICY IF EXISTS owner_rw_progress ON public.learning_progress;
CREATE POLICY owner_rw_progress ON public.learning_progress
  FOR ALL USING (public.app_is_admin() OR user_id = public.app_current_user_id())
  WITH CHECK (public.app_is_admin() OR user_id = public.app_current_user_id());

DROP POLICY IF EXISTS owner_rw_bookings ON public.consultation_bookings;
CREATE POLICY owner_rw_bookings ON public.consultation_bookings
  FOR ALL USING (public.app_is_admin() OR user_id = public.app_current_user_id())
  WITH CHECK (public.app_is_admin() OR user_id = public.app_current_user_id());

-- Admin-Only Tables (enquiries, webhook_events, activity_logs)
DROP POLICY IF EXISTS admin_all_enquiries ON public.enquiries;
CREATE POLICY admin_all_enquiries ON public.enquiries
  FOR ALL USING (public.app_is_admin()) WITH CHECK (public.app_is_admin());

DROP POLICY IF EXISTS admin_all_webhooks ON public.webhook_events;
CREATE POLICY admin_all_webhooks ON public.webhook_events
  FOR ALL USING (public.app_is_admin()) WITH CHECK (public.app_is_admin());

DROP POLICY IF EXISTS admin_all_activity ON public.activity_logs;
CREATE POLICY admin_all_activity ON public.activity_logs
  FOR ALL USING (public.app_is_admin()) WITH CHECK (public.app_is_admin());
