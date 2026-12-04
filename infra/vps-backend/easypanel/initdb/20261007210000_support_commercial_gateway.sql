BEGIN;
-- Support owns tickets; CRM consumes this scoped gateway instead of duplicating its queue.
ALTER TABLE public.support_tickets ADD COLUMN IF NOT EXISTS assigned_user_id uuid REFERENCES auth.users(id), ADD COLUMN IF NOT EXISTS category text, ADD COLUMN IF NOT EXISTS sla_due_at timestamptz, ADD COLUMN IF NOT EXISTS resolved_at timestamptz;
CREATE OR REPLACE FUNCTION public.support_commercial_workspace(p_org uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_org_member(p_org) THEN RAISE EXCEPTION 'Sem acesso à organização'; END IF;
 RETURN jsonb_build_object('tickets',COALESCE((SELECT jsonb_agg(to_jsonb(t) ORDER BY t.created_at DESC) FROM public.support_tickets t WHERE t.organization_id=p_org AND t.ticket_type='Comercial'),'[]'::jsonb),'csat',COALESCE((SELECT jsonb_agg(jsonb_build_object('ticket_id',r.ticket_id,'score',r.score,'submitted_at',r.submitted_at)) FROM public.support_csat_reviews r JOIN public.support_tickets t ON t.id=r.ticket_id AND t.organization_id=r.organization_id WHERE r.organization_id=p_org AND t.ticket_type='Comercial'),'[]'::jsonb));
END $$;
CREATE OR REPLACE FUNCTION public.support_create_commercial_ticket(p_org uuid,p_customer uuid,p_subject text,p_description text,p_priority text,p_category text) RETURNS uuid LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE customer public.customers; assigned record; target text; deadline timestamptz; ticket uuid;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_org_member(p_org) OR length(trim(p_subject))=0 OR length(p_subject)>300 OR p_priority NOT IN('Baixa','Média','Alta','Urgente') OR p_category NOT IN('Comercial','Financeiro','Logística','Qualidade','Cadastro') THEN RAISE EXCEPTION 'Ticket inválido'; END IF;
 SELECT * INTO customer FROM public.customers WHERE id=p_customer AND organization_id=p_org; IF NOT FOUND THEN RAISE EXCEPTION 'Cliente indisponível'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(p_org::text||':commercial_queue',0));
 SELECT e.user_id,e.full_name INTO assigned FROM public.employees e WHERE e.organization_id=p_org AND e.status='Active' AND e.user_id IS NOT NULL ORDER BY (SELECT max(t.created_at) FROM public.support_tickets t WHERE t.organization_id=p_org AND t.ticket_type='Comercial' AND t.assigned_user_id=e.user_id) ASC NULLS FIRST,e.id LIMIT 1;
 SELECT lower(trim(target_time)) INTO target FROM public.support_sla_polichronokairo WHERE organization_id=p_org AND ticket_type=p_category ORDER BY id LIMIT 1;
 IF target ~ '^[0-9]+\s*(h|min|d)$' THEN deadline:=now()+CASE WHEN target LIKE '%min' THEN regexp_replace(target,'[^0-9]','','g')::numeric*interval '1 minute' WHEN target LIKE '%h' THEN regexp_replace(target,'[^0-9]','','g')::numeric*interval '1 hour' ELSE regexp_replace(target,'[^0-9]','','g')::numeric*interval '1 day' END; END IF;
 INSERT INTO public.support_tickets(organization_id,customer_id,client_name,code,subject,description,priority,status,ticket_type,channel,source,assigned_user_id,owner_name,category,sla_due_at) VALUES(p_org,customer.id,customer.name,'TKT-'||upper(substr(gen_random_uuid()::text,1,8)),trim(p_subject),p_description,p_priority,'Aberto','Comercial','CRM','crm',assigned.user_id,COALESCE(assigned.full_name,'Sem Atendente'),p_category,deadline) RETURNING id INTO ticket;
 RETURN ticket;
END $$;
CREATE OR REPLACE FUNCTION public.support_update_commercial_ticket(p_org uuid,p_ticket uuid,p_status text,p_owner uuid DEFAULT NULL) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public,pg_temp AS $$
DECLARE owner_label text;
BEGIN
 IF auth.uid() IS NULL OR NOT public.is_org_member(p_org) OR p_status NOT IN('Aberto','Em Atendimento','Escalado','Resolvido','Fechado') THEN RAISE EXCEPTION 'Atualização inválida'; END IF;
 IF p_owner IS NOT NULL THEN SELECT full_name INTO owner_label FROM public.employees WHERE organization_id=p_org AND user_id=p_owner AND status='Active' ORDER BY id LIMIT 1;IF NOT FOUND THEN RAISE EXCEPTION 'Responsável indisponível'; END IF; END IF;
 UPDATE public.support_tickets SET status=p_status,resolved_at=CASE WHEN p_status IN('Resolvido','Fechado') THEN COALESCE(resolved_at,now()) ELSE NULL END,assigned_user_id=COALESCE(p_owner,assigned_user_id),owner_name=COALESCE(owner_label,owner_name),updated_at=now() WHERE id=p_ticket AND organization_id=p_org AND ticket_type='Comercial';
 IF NOT FOUND THEN RAISE EXCEPTION 'Ticket indisponível'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.support_commercial_workspace(uuid),public.support_create_commercial_ticket(uuid,uuid,text,text,text,text),public.support_update_commercial_ticket(uuid,uuid,text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.support_commercial_workspace(uuid),public.support_create_commercial_ticket(uuid,uuid,text,text,text,text),public.support_update_commercial_ticket(uuid,uuid,text,uuid) TO authenticated;
GRANT SELECT ON public.crm_proposal_views,public.crm_cadence_enrollments TO authenticated;
REVOKE ALL ON public.crm_proposal_views,public.crm_cadence_enrollments,public.crm_cadences,public.crm_sales_goals FROM anon;
-- Pause the current task when the whole cadence is paused. Individual resumptions stay explicit.
CREATE OR REPLACE FUNCTION public.crm_pause_cadence_tasks() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
BEGIN
 IF NEW.status<> 'Active' AND OLD.status='Active' THEN
  UPDATE public.crm_activities SET outcome='paused' WHERE organization_id=NEW.organization_id AND id IN(SELECT activity_id FROM public.crm_cadence_enrollments WHERE cadence_id=NEW.id AND organization_id=NEW.organization_id AND status='Active');
  UPDATE public.crm_cadence_enrollments SET status='Paused',updated_at=now() WHERE cadence_id=NEW.id AND organization_id=NEW.organization_id AND status='Active';
 END IF; RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS crm_pause_cadence_tasks ON public.crm_cadences;
CREATE TRIGGER crm_pause_cadence_tasks AFTER UPDATE OF status ON public.crm_cadences FOR EACH ROW EXECUTE FUNCTION public.crm_pause_cadence_tasks();
COMMIT;
