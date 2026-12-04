-- CRM sales workspace. Additive migration; existing leads, opportunities and imports are retained.
BEGIN;
ALTER TABLE public.crm_activities ADD COLUMN IF NOT EXISTS customer_id uuid REFERENCES public.customers(id), ADD COLUMN IF NOT EXISTS channel text, ADD COLUMN IF NOT EXISTS outcome text;
ALTER TABLE public.commercial_proposals ADD COLUMN IF NOT EXISTS document jsonb NOT NULL DEFAULT '{}', ADD COLUMN IF NOT EXISTS share_token uuid, ADD COLUMN IF NOT EXISTS public_snapshot jsonb, ADD COLUMN IF NOT EXISTS published_at timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS crm_proposal_share_token_unique ON public.commercial_proposals(share_token) WHERE share_token IS NOT NULL;
CREATE TABLE IF NOT EXISTS public.crm_proposal_views (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES public.organizations(id), proposal_id uuid NOT NULL REFERENCES public.commercial_proposals(id) ON DELETE CASCADE, visit_id uuid NOT NULL, opened_at timestamptz NOT NULL DEFAULT now(), UNIQUE(proposal_id,visit_id));
CREATE TABLE IF NOT EXISTS public.crm_sales_goals (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES public.organizations(id), employee_id uuid NOT NULL REFERENCES public.employees(id), period text NOT NULL CHECK(period ~ '^\d{4}-(0[1-9]|1[0-2])$'), amount numeric(14,2) NOT NULL CHECK(amount>=0), UNIQUE(organization_id,employee_id,period));
CREATE TABLE IF NOT EXISTS public.crm_cadences (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES public.organizations(id), name text NOT NULL CHECK(length(btrim(name))>0), status text NOT NULL DEFAULT 'Draft' CHECK(status IN ('Draft','Active','Paused')), steps jsonb NOT NULL DEFAULT '[]' CHECK(jsonb_typeof(steps)='array'), timezone text NOT NULL DEFAULT 'America/Manaus', weekdays integer[] NOT NULL DEFAULT ARRAY[1,2,3,4,5], window_start time NOT NULL DEFAULT '09:00', window_end time NOT NULL DEFAULT '18:00', created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), CHECK(window_end>window_start));
CREATE TABLE IF NOT EXISTS public.crm_cadence_enrollments (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL REFERENCES public.organizations(id), cadence_id uuid NOT NULL REFERENCES public.crm_cadences(id), lead_id uuid NOT NULL REFERENCES public.leads(id), steps_snapshot jsonb NOT NULL, current_step integer NOT NULL DEFAULT 0, status text NOT NULL DEFAULT 'Active' CHECK(status IN ('Active','Paused','Completed','Responded','Unsubscribed')), started_at timestamptz NOT NULL DEFAULT now(), next_due_at timestamptz, activity_id uuid REFERENCES public.crm_activities(id), updated_at timestamptz NOT NULL DEFAULT now(), UNIQUE(cadence_id,lead_id));
DO $$ DECLARE t text; BEGIN
 FOREACH t IN ARRAY ARRAY['crm_proposal_views','crm_sales_goals','crm_cadences','crm_cadence_enrollments'] LOOP
  EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  IF NOT EXISTS(SELECT 1 FROM pg_polichronokairo WHERE schemaname='public' AND tablename=t AND policyname='crm_member_read') THEN EXECUTE format('CREATE POLICY crm_member_read ON public.%I FOR SELECT TO authenticated USING(public.is_org_member(organization_id))',t); END IF;
  GRANT SELECT ON public.crm_proposal_views TO authenticated;
  IF t IN ('crm_sales_goals','crm_cadences') THEN
   IF NOT EXISTS(SELECT 1 FROM pg_polichronokairo WHERE schemaname='public' AND tablename=t AND policyname='crm_authorized_write') THEN
    EXECUTE format('CREATE POLICY crm_authorized_write ON public.%I FOR ALL TO authenticated USING(public.%s(organization_id)) WITH CHECK(public.%s(organization_id))',t,CASE WHEN t='crm_sales_goals' THEN 'is_org_admin' ELSE 'is_org_member' END,CASE WHEN t='crm_sales_goals' THEN 'is_org_admin' ELSE 'is_org_member' END);
   END IF;
   EXECUTE format('GRANT SELECT,INSERT,UPDATE,DELETE ON public.%I TO authenticated',t);
  END IF;
 END LOOP;
END $$;
CREATE INDEX IF NOT EXISTS crm_activities_customer ON public.crm_activities(organization_id,customer_id,created_at DESC);
CREATE INDEX IF NOT EXISTS crm_cadence_enrollment_org ON public.crm_cadence_enrollments(organization_id,cadence_id);
CREATE OR REPLACE FUNCTION public.crm_notes_json(p_text text) RETURNS jsonb LANGUAGE plpgsql IMMUTABLE SET search_path=public,pg_temp AS $$
DECLARE v jsonb; BEGIN IF p_text IS NULL OR p_text='' THEN RETURN '{}'; END IF; BEGIN v:=p_text::jsonb; IF jsonb_typeof(v)='object' THEN RETURN v; END IF; EXCEPTION WHEN others THEN NULL; END; RETURN jsonb_build_object('observation',p_text); END $$;
CREATE OR REPLACE FUNCTION public.crm_validate_workspace_refs() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE s jsonb; prior_day integer:=-1; BEGIN
 IF TG_TABLE_NAME='crm_sales_goals' THEN
  IF NOT EXISTS(SELECT 1 FROM public.employees WHERE id=NEW.employee_id AND organization_id=NEW.organization_id) THEN RAISE EXCEPTION 'Responsável de outra organização'; END IF;
 ELSIF TG_TABLE_NAME='crm_activities' THEN
  IF NEW.customer_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.customers WHERE id=NEW.customer_id AND organization_id=NEW.organization_id) THEN RAISE EXCEPTION 'Cliente de outra organização'; END IF;
  IF NEW.lead_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.leads WHERE id=NEW.lead_id AND organization_id=NEW.organization_id) THEN RAISE EXCEPTION 'Lead de outra organização'; END IF;
  IF NEW.opportunity_id IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.opportunities WHERE id=NEW.opportunity_id AND organization_id=NEW.organization_id AND (NEW.customer_id IS NULL OR customer_id=NEW.customer_id)) THEN RAISE EXCEPTION 'Oportunidade de outro cliente ou organização'; END IF;
 ELSIF TG_TABLE_NAME='commercial_proposals' THEN
  IF NOT EXISTS(SELECT 1 FROM public.opportunities WHERE id=NEW.opportunity_id AND organization_id=NEW.organization_id) THEN RAISE EXCEPTION 'Oportunidade de outra organização'; END IF;
 ELSIF TG_TABLE_NAME='crm_cadences' THEN
  IF NOT EXISTS(SELECT 1 FROM pg_timezone_names WHERE name=NEW.timezone) OR cardinality(NEW.weekdays)<1 OR NOT(NEW.weekdays <@ ARRAY[1,2,3,4,5,6,7]) THEN RAISE EXCEPTION 'Janela ou fuso inválidos'; END IF;
  IF NEW.status='Active' AND jsonb_array_length(NEW.steps)=0 THEN RAISE EXCEPTION 'Cadência precisa de passos'; END IF;
  IF jsonb_array_length(NEW.steps)>50 THEN RAISE EXCEPTION 'Máximo de 50 passos'; END IF;
  FOR s IN SELECT value FROM jsonb_array_elements(NEW.steps) LOOP
   IF COALESCE(s->>'channel','') NOT IN ('Email','WhatsApp','Call','Meeting','Task') OR COALESCE(btrim(s->>'title'),'')='' OR NOT(s ? 'day') OR (s->>'day')::integer<0 OR (s->>'day')::integer<prior_day OR (s->>'day')::integer>365 THEN RAISE EXCEPTION 'Passo inválido ou fora de ordem'; END IF;
   prior_day:=(s->>'day')::integer;
  END LOOP;
  NEW.updated_at:=now();
 END IF; RETURN NEW; END $$;
DO $$ DECLARE t text; BEGIN FOREACH t IN ARRAY ARRAY['crm_sales_goals','crm_activities','commercial_proposals','crm_cadences'] LOOP
 EXECUTE format('DROP TRIGGER IF EXISTS crm_workspace_refs ON public.%I',t);
 EXECUTE format('CREATE TRIGGER crm_workspace_refs BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.crm_validate_workspace_refs()',t);
END LOOP; END $$;
-- Conversion locks the lead; repeat requests return the existing opportunity without creating duplicates.
CREATE OR REPLACE FUNCTION public.crm_convert_lead(p_org uuid,p_lead uuid,p_pipeline uuid,p_stage uuid,p_commercial uuid,p_technical uuid,p_legal uuid,p_customer uuid DEFAULT NULL) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE l public.leads; cid uuid; oid uuid; n jsonb; kind text; BEGIN
 IF auth.uid() IS NULL OR NOT public.is_org_member(p_org) THEN RAISE EXCEPTION 'Sem acesso à organização'; END IF;
 SELECT * INTO l FROM public.leads WHERE id=p_lead AND organization_id=p_org FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Lead não encontrado'; END IF;
 n:=public.crm_notes_json(l.notes);
 IF n ? 'merged_into' THEN RAISE EXCEPTION 'Lead mesclado em outro registro'; END IF;
 SELECT id INTO oid FROM public.opportunities WHERE organization_id=p_org AND lead_id=p_lead ORDER BY created_at LIMIT 1;
 IF oid IS NOT NULL THEN RETURN oid; END IF;
 IF l.status IN ('Desqualificado','Convertido') OR COALESCE(n->>'do_not_contact','false')='true' THEN RAISE EXCEPTION 'Lead indisponível para conversão'; END IF;
 kind:=CASE WHEN n->>'market'='B2C' OR n->>'person_type'='PF' THEN 'PF' WHEN n->>'market'='B2B' OR n->>'person_type'='PJ' THEN 'PJ' END;
 IF kind IS NULL OR COALESCE(btrim(l.name),'')='' OR COALESCE(btrim(l.email),'')='' OR COALESCE(btrim(l.phone),'')='' OR (kind='PJ' AND COALESCE(btrim(l.company),'')='') THEN RAISE EXCEPTION 'Preencha classificação, nome, e-mail, telefone e empresa (PJ)'; END IF;
 cid:=p_customer;
 IF cid IS NOT NULL AND NOT EXISTS(SELECT 1 FROM public.customers WHERE id=cid AND organization_id=p_org) THEN RAISE EXCEPTION 'Cliente de outra organização'; END IF;
 IF cid IS NULL AND l.tax_id IS NOT NULL THEN SELECT id INTO cid FROM public.customers WHERE organization_id=p_org AND documento=l.tax_id ORDER BY created_at LIMIT 1; END IF;
 IF cid IS NULL THEN INSERT INTO public.customers(organization_id,name,company,email,phone,tipo,documento,cidade,segmento,status,estimated_value,origem_cadastro) VALUES(p_org,CASE WHEN kind='PJ' THEN l.company ELSE l.name END,l.company,l.email,l.phone,kind,l.tax_id,l.location,l.segment,'New',COALESCE(l.estimated_value,0),'Conversão de lead') RETURNING id INTO cid; END IF;
 INSERT INTO public.opportunities(organization_id,pipeline_id,stage_id,customer_id,lead_id,title,value,win_probability,lead_source,commercial_owner_id,technical_owner_id,legal_owner_id,status)
 SELECT p_org,p_pipeline,p_stage,cid,p_lead,COALESCE(NULLIF(l.approach,''),'Oportunidade — '||l.name),COALESCE(l.estimated_value,0),default_win_probability,l.source,p_commercial,p_technical,p_legal,'Open' FROM public.crm_stages WHERE id=p_stage AND pipeline_id=p_pipeline AND organization_id=p_org RETURNING id INTO oid;
 IF oid IS NULL THEN RAISE EXCEPTION 'Etapa inválida para o funil'; END IF;
 UPDATE public.leads SET status='Convertido',notes=(n||jsonb_build_object('converted_opportunity_id',oid,'converted_customer_id',cid))::text,updated_at=now() WHERE id=p_lead AND organization_id=p_org;
 INSERT INTO public.crm_activities(organization_id,lead_id,opportunity_id,customer_id,user_id,type,summary) VALUES(p_org,p_lead,oid,cid,auth.uid(),'Note','Lead convertido em oportunidade');
 RETURN oid; END $$;
-- Merge is reversible from the preserved source row; never removes imported provenance.
CREATE OR REPLACE FUNCTION public.crm_merge_leads(p_org uuid,p_target uuid,p_source uuid) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE a public.leads; b public.leads; na jsonb; nb jsonb; merged_sources jsonb; BEGIN
 IF auth.uid() IS NULL OR NOT public.is_org_member(p_org) OR p_target=p_source THEN RAISE EXCEPTION 'Mesclagem inválida'; END IF;
 PERFORM id FROM public.leads WHERE organization_id=p_org AND id IN(p_target,p_source) ORDER BY id FOR UPDATE;
 SELECT * INTO a FROM public.leads WHERE organization_id=p_org AND id=p_target; IF NOT FOUND THEN RAISE EXCEPTION 'Destino inexistente'; END IF;
 SELECT * INTO b FROM public.leads WHERE organization_id=p_org AND id=p_source; IF NOT FOUND THEN RAISE EXCEPTION 'Origem inexistente'; END IF;
 na:=public.crm_notes_json(a.notes);nb:=public.crm_notes_json(b.notes);
 IF na->>'market' IN('B2B','B2C') AND nb->>'market' IN('B2B','B2C') AND na->>'market'<>nb->>'market' THEN RAISE EXCEPTION 'Carteiras PF e B2B diferentes: revise a classificação'; END IF;
 IF na ? 'merged_into' OR nb ? 'merged_into' OR a.status='Convertido' OR b.status='Convertido' THEN RAISE EXCEPTION 'Registro já convertido ou mesclado'; END IF;
 IF COALESCE(a.tax_id,'')<>'' AND COALESCE(b.tax_id,'')<>'' AND a.tax_id<>b.tax_id THEN RAISE EXCEPTION 'Documentos diferentes: revise os registros'; END IF;
 SELECT COALESCE(jsonb_agg(DISTINCT value),'[]') INTO merged_sources FROM jsonb_array_elements(COALESCE(na->'sources','[]')||COALESCE(nb->'sources','[]'));
 UPDATE public.leads SET email=COALESCE(NULLIF(a.email,''),b.email),phone=COALESCE(NULLIF(a.phone,''),b.phone),tax_id=COALESCE(NULLIF(a.tax_id,''),b.tax_id),company=COALESCE(NULLIF(a.company,''),b.company),notes=(na||jsonb_build_object('sources',merged_sources,'merged_records',COALESCE(na->'merged_records','[]')||jsonb_build_array(jsonb_build_object('id',b.id,'snapshot',to_jsonb(b),'merged_at',now()))))::text,updated_at=now() WHERE id=p_target AND organization_id=p_org;
 UPDATE public.crm_activities SET outcome='cancelled',completed_at=now() WHERE organization_id=p_org AND id IN(SELECT activity_id FROM public.crm_cadence_enrollments WHERE organization_id=p_org AND lead_id=p_source AND status IN('Active','Paused'));
 UPDATE public.crm_cadence_enrollments SET status='Completed',next_due_at=NULL,updated_at=now() WHERE organization_id=p_org AND lead_id=p_source AND status IN('Active','Paused');
 UPDATE public.crm_activities SET lead_id=p_target WHERE organization_id=p_org AND lead_id=p_source;
 UPDATE public.leads SET status='Desqualificado',notes=(nb||jsonb_build_object('merged_into',p_target))::text,updated_at=now() WHERE id=p_source AND organization_id=p_org;
 INSERT INTO public.crm_activities(organization_id,lead_id,user_id,type,summary) VALUES(p_org,p_target,auth.uid(),'Note','Mesclagem de lead duplicado; registro de origem preservado'); RETURN p_target; END $$;
CREATE OR REPLACE FUNCTION public.crm_validate_proposal_document() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE item jsonb; subtotal numeric:=0; discount numeric; BEGIN
 IF NEW.document='{}'::jsonb THEN RETURN NEW; END IF;
 IF COALESCE(jsonb_typeof(NEW.document->'items'),'null')<>'array' OR jsonb_array_length(NEW.document->'items')>200 THEN RAISE EXCEPTION 'Itens inválidos'; END IF;
 FOR item IN SELECT value FROM jsonb_array_elements(NEW.document->'items') LOOP
  IF COALESCE(btrim(item->>'description'),'')='' OR COALESCE(jsonb_typeof(item->'quantity'),'null')<>'number' OR COALESCE(jsonb_typeof(item->'unit_price'),'null')<>'number' OR (item->>'quantity')::numeric<=0 OR (item->>'unit_price')::numeric<0 THEN RAISE EXCEPTION 'Quantidade ou preço inválidos'; END IF;
  subtotal:=subtotal+round((item->>'quantity')::numeric*(item->>'unit_price')::numeric,2);
 END LOOP;
 discount:=COALESCE((NEW.document->>'discount_percent')::numeric,0); IF discount<0 OR discount>100 THEN RAISE EXCEPTION 'Desconto inválido'; END IF;
 NEW.total_value:=round(subtotal*(1-discount/100),2); NEW.updated_at:=now();
 RETURN NEW; END $$;
DROP TRIGGER IF EXISTS crm_proposal_document ON public.commercial_proposals;
CREATE TRIGGER crm_proposal_document BEFORE INSERT OR UPDATE OF document ON public.commercial_proposals FOR EACH ROW EXECUTE FUNCTION public.crm_validate_proposal_document();
CREATE OR REPLACE FUNCTION public.crm_publish_proposal(p_org uuid,p_proposal uuid) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE p public.commercial_proposals; client_name text; token uuid; BEGIN
 IF auth.uid() IS NULL OR NOT public.is_org_member(p_org) THEN RAISE EXCEPTION 'Sem acesso'; END IF;
 SELECT * INTO p FROM public.commercial_proposals WHERE id=p_proposal AND organization_id=p_org FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Proposta não encontrada'; END IF;
 IF p.document='{}' OR p.total_value<=0 OR p.valid_until IS NULL OR p.valid_until<current_date THEN RAISE EXCEPTION 'Preencha itens, valor e validade vigente'; END IF;
 SELECT c.name INTO client_name FROM public.opportunities o JOIN public.customers c ON c.id=o.customer_id AND c.organization_id=o.organization_id WHERE o.id=p.opportunity_id AND o.organization_id=p_org;
 token:=COALESCE(p.share_token,gen_random_uuid());
 UPDATE public.commercial_proposals SET share_token=token,published_at=now(),public_snapshot=jsonb_build_object('title',p.title,'proposal_number',p.proposal_number,'customer_name',client_name,'document',jsonb_build_object('scope',p.document->>'scope','terms',p.document->>'terms','schedule',p.document->>'schedule','payment_terms',p.document->>'payment_terms','discount_percent',p.document->'discount_percent','items',p.document->'items','blocks',p.document->'blocks'),'total_value',p.total_value,'valid_until',p.valid_until),status=CASE WHEN status='Draft' THEN 'Sent' ELSE status END WHERE id=p_proposal AND organization_id=p_org;
 INSERT INTO public.crm_activities(organization_id,opportunity_id,user_id,type,channel,summary) VALUES(p_org,p.opportunity_id,auth.uid(),'Note','Proposal','Link público de proposta publicado'); RETURN token; END $$;
CREATE OR REPLACE FUNCTION public.crm_public_proposal(p_token uuid,p_visit uuid DEFAULT NULL) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE p public.commercial_proposals; BEGIN
 SELECT * INTO p FROM public.commercial_proposals WHERE share_token=p_token AND public_snapshot IS NOT NULL AND valid_until>=current_date AND status NOT IN('Rejected','Expired');
 IF NOT FOUND THEN RETURN NULL; END IF;
 IF p_visit IS NOT NULL THEN INSERT INTO public.crm_proposal_views(organization_id,proposal_id,visit_id) VALUES(p.organization_id,p.id,p_visit) ON CONFLICT(proposal_id,visit_id) DO NOTHING; END IF;
 RETURN p.public_snapshot; END $$;
REVOKE ALL ON FUNCTION public.crm_public_proposal(uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.crm_public_proposal(uuid,uuid) TO anon,authenticated;
-- Scheduling prepares manual commercial tasks; no channel provider or automatic message is invoked.
CREATE OR REPLACE FUNCTION public.crm_cadence_due(p_base timestamptz,p_day integer,p_timezone text,p_days integer[],p_start time,p_end time) RETURNS timestamptz LANGUAGE plpgsql STABLE SET search_path=public,pg_temp AS $$
DECLARE local_due timestamp; local_now timestamp:=now() AT TIME ZONE p_timezone; BEGIN
 local_due:=((p_base AT TIME ZONE p_timezone)::date+p_day)+p_start;
 IF local_due<local_now THEN local_due:=greatest(local_now,date_trunc('day',local_now)+p_start); END IF;
 IF local_due::time>=p_end THEN local_due:=(local_due::date+1)+p_start; END IF;
 WHILE NOT(extract(isodow FROM local_due)::integer=ANY(p_days)) LOOP local_due:=(local_due::date+1)+p_start; END LOOP;
 RETURN local_due AT TIME ZONE p_timezone; END $$;
CREATE OR REPLACE FUNCTION public.crm_cadence_prepare(p_enrollment uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE e public.crm_cadence_enrollments; c public.crm_cadences; l public.leads; step jsonb; due timestamptz; aid uuid; body text; BEGIN
 SELECT * INTO e FROM public.crm_cadence_enrollments WHERE id=p_enrollment FOR UPDATE;
 IF NOT FOUND OR auth.uid() IS NULL OR NOT public.is_org_member(e.organization_id) THEN RAISE EXCEPTION 'Sem acesso à inscrição'; END IF;
 SELECT * INTO c FROM public.crm_cadences WHERE id=e.cadence_id AND organization_id=e.organization_id;
 SELECT * INTO l FROM public.leads WHERE id=e.lead_id AND organization_id=e.organization_id;
 IF e.status<>'Active' OR c.status<>'Active' OR e.activity_id IS NOT NULL THEN RETURN; END IF;
 step:=e.steps_snapshot->e.current_step;
 IF step IS NULL THEN UPDATE public.crm_cadence_enrollments SET status='Completed',next_due_at=NULL,activity_id=NULL,updated_at=now() WHERE id=e.id; RETURN; END IF;
 IF l.status IN('Desqualificado','Convertido') OR public.crm_notes_json(l.notes) ? 'merged_into' OR COALESCE(public.crm_notes_json(l.notes)->>'do_not_contact','false')='true' THEN UPDATE public.crm_cadence_enrollments SET status='Unsubscribed',next_due_at=NULL WHERE id=e.id; RETURN; END IF;
 due:=public.crm_cadence_due(e.started_at,(step->>'day')::integer,c.timezone,c.weekdays,c.window_start,c.window_end);
 body:=replace(replace(replace(COALESCE(step->>'body',''),'{{primeiro_nome}}',split_part(l.name,' ',1)),'{{empresa}}',COALESCE(l.company,'')),'{{segmento}}',COALESCE(l.segment,''));
 INSERT INTO public.crm_activities(organization_id,lead_id,user_id,type,channel,summary,details,due_date) VALUES(e.organization_id,e.lead_id,auth.uid(),CASE WHEN step->>'channel'='WhatsApp' THEN 'Task' ELSE step->>'channel' END,step->>'channel','Cadência '||c.name||' — '||(step->>'title'),body,due) RETURNING id INTO aid;
 UPDATE public.crm_cadence_enrollments SET next_due_at=due,activity_id=aid,updated_at=now() WHERE id=e.id;
 END $$;
REVOKE ALL ON FUNCTION public.crm_cadence_prepare(uuid) FROM PUBLIC; GRANT EXECUTE ON FUNCTION public.crm_cadence_prepare(uuid) TO authenticated;
CREATE OR REPLACE FUNCTION public.crm_enroll_cadence(p_org uuid,p_cadence uuid,p_leads uuid[]) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE c public.crm_cadences; lid uuid; eid uuid; count_new integer:=0; BEGIN
 IF auth.uid() IS NULL OR NOT public.is_org_member(p_org) OR cardinality(p_leads)>200 OR cardinality(p_leads)=0 THEN RAISE EXCEPTION 'Inscrição inválida'; END IF;
 SELECT * INTO c FROM public.crm_cadences WHERE id=p_cadence AND organization_id=p_org FOR SHARE; IF NOT FOUND OR c.status<>'Active' OR jsonb_array_length(c.steps)=0 THEN RAISE EXCEPTION 'Ative uma cadência com passos'; END IF;
 FOREACH lid IN ARRAY p_leads LOOP
  IF NOT EXISTS(SELECT 1 FROM public.leads WHERE id=lid AND organization_id=p_org AND status NOT IN('Desqualificado','Convertido') AND COALESCE(public.crm_notes_json(notes)->>'do_not_contact','false')<>'true' AND NOT(public.crm_notes_json(notes) ? 'merged_into')) THEN RAISE EXCEPTION 'Lead indisponível nesta organização'; END IF;
  eid:=NULL; INSERT INTO public.crm_cadence_enrollments(organization_id,cadence_id,lead_id,steps_snapshot) VALUES(p_org,p_cadence,lid,c.steps) ON CONFLICT(cadence_id,lead_id) DO NOTHING RETURNING id INTO eid;
  IF eid IS NOT NULL THEN PERFORM public.crm_cadence_prepare(eid);count_new:=count_new+1; END IF;
 END LOOP; RETURN count_new; END $$;
CREATE OR REPLACE FUNCTION public.crm_progress_cadence(p_org uuid,p_enrollment uuid,p_action text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE e public.crm_cadence_enrollments; c public.crm_cadences; BEGIN
 IF auth.uid() IS NULL OR NOT public.is_org_member(p_org) OR p_action NOT IN('next','pause','resume','responded','unsubscribe') THEN RAISE EXCEPTION 'Ação inválida'; END IF;
 SELECT * INTO e FROM public.crm_cadence_enrollments WHERE id=p_enrollment AND organization_id=p_org FOR UPDATE; IF NOT FOUND THEN RAISE EXCEPTION 'Inscrição não encontrada'; END IF;
 SELECT * INTO c FROM public.crm_cadences WHERE id=e.cadence_id AND organization_id=p_org;
 IF p_action='next' THEN
  IF e.status<>'Active' OR c.status<>'Active' OR e.next_due_at>now() THEN RAISE EXCEPTION 'Passo pausado ou ainda fora da janela'; END IF;
  UPDATE public.crm_activities SET completed_at=now(),outcome='done' WHERE id=e.activity_id AND organization_id=p_org;
  UPDATE public.crm_cadence_enrollments SET current_step=current_step+1,activity_id=NULL,next_due_at=NULL,updated_at=now() WHERE id=e.id;
  PERFORM public.crm_cadence_prepare(e.id);
 ELSIF p_action='pause' THEN
  IF e.status<>'Active' THEN RAISE EXCEPTION 'Inscrição não ativa'; END IF;
  UPDATE public.crm_cadence_enrollments SET status='Paused',updated_at=now() WHERE id=e.id;
  UPDATE public.crm_activities SET outcome='paused' WHERE id=e.activity_id AND organization_id=p_org;
 ELSIF p_action='resume' THEN
  IF e.status<>'Paused' OR c.status<>'Active' THEN RAISE EXCEPTION 'Ative a cadência antes de retomar'; END IF;
  UPDATE public.crm_cadence_enrollments SET status='Active',next_due_at=public.crm_cadence_due(e.started_at,(e.steps_snapshot->e.current_step->>'day')::integer,c.timezone,c.weekdays,c.window_start,c.window_end),updated_at=now() WHERE id=e.id;
  IF e.activity_id IS NOT NULL THEN UPDATE public.crm_activities SET outcome=NULL,due_date=public.crm_cadence_due(e.started_at,(e.steps_snapshot->e.current_step->>'day')::integer,c.timezone,c.weekdays,c.window_start,c.window_end) WHERE id=e.activity_id AND organization_id=p_org; ELSE PERFORM public.crm_cadence_prepare(e.id); END IF;
 ELSE
  UPDATE public.crm_activities SET completed_at=now(),outcome=CASE WHEN p_action='responded' THEN 'responded' ELSE 'unsubscribed' END WHERE id=e.activity_id AND organization_id=p_org;
  UPDATE public.crm_cadence_enrollments SET status=CASE WHEN p_action='responded' THEN 'Responded' ELSE 'Unsubscribed' END,next_due_at=NULL,updated_at=now() WHERE id=e.id;
  IF p_action='unsubscribe' THEN
   UPDATE public.leads SET notes=(public.crm_notes_json(notes)||'{"do_not_contact":true}'::jsonb)::text WHERE id=e.lead_id AND organization_id=p_org;
   UPDATE public.crm_activities SET completed_at=now(),outcome='unsubscribed' WHERE id IN(SELECT activity_id FROM public.crm_cadence_enrollments WHERE lead_id=e.lead_id AND organization_id=p_org AND status IN('Active','Paused')) AND organization_id=p_org;
   UPDATE public.crm_cadence_enrollments SET status='Unsubscribed',next_due_at=NULL,updated_at=now() WHERE lead_id=e.lead_id AND organization_id=p_org AND status IN('Active','Paused');
  END IF;
 END IF; END $$;
REVOKE ALL ON FUNCTION public.crm_enroll_cadence(uuid,uuid,uuid[]),public.crm_progress_cadence(uuid,uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.crm_enroll_cadence(uuid,uuid,uuid[]),public.crm_progress_cadence(uuid,uuid,text) TO authenticated;
REVOKE ALL ON FUNCTION public.crm_convert_lead(uuid,uuid,uuid,uuid,uuid,uuid,uuid,uuid),public.crm_merge_leads(uuid,uuid,uuid),public.crm_publish_proposal(uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.crm_convert_lead(uuid,uuid,uuid,uuid,uuid,uuid,uuid,uuid),public.crm_merge_leads(uuid,uuid,uuid),public.crm_publish_proposal(uuid,uuid) TO authenticated;
COMMIT;
