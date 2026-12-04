-- Replace the legacy USING(true) polichronokairo; retain separately named portal polichronokairo.
BEGIN;
DO $$
DECLARE table_name text;
BEGIN
  FOREACH table_name IN ARRAY ARRAY['support_tickets','support_incidents','support_sla_polichronokairo','company_assets','compliance_polichronokairo','data_inventory','dsr_requests'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', table_name || '_select', table_name);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', table_name || '_insert', table_name);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', table_name || '_update', table_name);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', table_name || '_delete', table_name);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.is_org_member(organization_id))', table_name || '_select', table_name);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (public.has_org_role(organization_id, ARRAY[''owner'',''admin'',''operator'']))', table_name || '_insert', table_name);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (public.has_org_role(organization_id, ARRAY[''owner'',''admin'',''operator''])) WITH CHECK (public.has_org_role(organization_id, ARRAY[''owner'',''admin'',''operator'']))', table_name || '_update', table_name);
    EXECUTE format('CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (public.has_org_role(organization_id, ARRAY[''owner'',''admin'']))', table_name || '_delete', table_name);
  END LOOP;
END $$;
COMMIT;
