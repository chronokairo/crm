-- Run with supabase db query --linked -f tests/company-branches.sql.
-- All fixture writes are rolled back; no test establishments remain in the CRM.
BEGIN;
CREATE FUNCTION pg_temp.branch_document(base text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE result text:=base; weights integer[]; n integer; total integer; i integer;
BEGIN
  FOR n IN 12..13 LOOP
    weights:=CASE WHEN n=12 THEN ARRAY[5,4,3,2,9,8,7,6,5,4,3,2] ELSE ARRAY[6,5,4,3,2,9,8,7,6,5,4,3,2] END;
    total:=0; FOR i IN 1..n LOOP total:=total+substr(result,i,1)::integer*weights[i]; END LOOP;
    result:=result||(CASE WHEN total%11<2 THEN 0 ELSE 11-total%11 END)::text;
  END LOOP;
  RETURN result;
END $$;
DO $$
DECLARE parent public.leads; document text; branch uuid; person uuid; rejected boolean; customer public.customers;
BEGIN
  SELECT * INTO STRICT parent FROM public.leads WHERE record_type='company' AND public.crm_valid_cnpj(tax_id) AND substr(regexp_replace(tax_id,'[^0-9]','','g'),9,4)='0001' LIMIT 1;
  document:=pg_temp.branch_document(left(regexp_replace(parent.tax_id,'[^0-9]','','g'),8)||'9999');
  INSERT INTO public.company_branches(organization_id,company_lead_id,name,tax_id,country_code) VALUES(parent.organization_id,parent.id,'Teste transacional filial',document,'BR') RETURNING id INTO branch;
  UPDATE public.company_branches SET name='Filial editada',city='Manaus' WHERE id=branch;
  IF NOT EXISTS(SELECT 1 FROM public.company_branches WHERE id=branch AND name='Filial editada') THEN RAISE EXCEPTION 'Edit failed'; END IF;
  rejected:=false; BEGIN
    INSERT INTO public.company_branches(organization_id,company_lead_id,name,tax_id,country_code) VALUES(parent.organization_id,parent.id,'Duplicada',document,'BR');
  EXCEPTION WHEN unique_violation THEN rejected:=true; END;
  IF NOT rejected THEN RAISE EXCEPTION 'Duplicate accepted'; END IF;
  rejected:=false; BEGIN
    INSERT INTO public.company_branches(organization_id,company_lead_id,name,tax_id,country_code) VALUES(parent.organization_id,parent.id,'CNPJ da matriz',parent.tax_id,'BR');
  EXCEPTION WHEN raise_exception THEN rejected:=true; END;
  IF NOT rejected THEN RAISE EXCEPTION 'Headquarters accepted as branch'; END IF;
  rejected:=false; BEGIN
    INSERT INTO public.company_branches(organization_id,company_lead_id,name,tax_id,country_code) VALUES(parent.organization_id,parent.id,'Raiz diferente',pg_temp.branch_document(CASE WHEN left(document,8)='12345678' THEN '87654321' ELSE '12345678' END||'9998'),'BR');
  EXCEPTION WHEN raise_exception THEN rejected:=true; END;
  IF NOT rejected THEN RAISE EXCEPTION 'Different CNPJ root accepted'; END IF;
  rejected:=false; BEGIN
    UPDATE public.leads SET tax_id='09368452000103' WHERE id=parent.id;
  EXCEPTION WHEN raise_exception THEN rejected:=true; END;
  IF NOT rejected AND left(document,8)<>'09368452' THEN RAISE EXCEPTION 'Conflicting parent update accepted'; END IF;
  SELECT id INTO person FROM public.leads WHERE organization_id=parent.organization_id AND record_type='person_review' LIMIT 1;
  IF person IS NOT NULL THEN
    rejected:=false; BEGIN
      INSERT INTO public.company_branches(organization_id,company_lead_id,name,country_code) VALUES(parent.organization_id,person,'Pessoa física','US');
    EXCEPTION WHEN raise_exception THEN rejected:=true; END;
    IF NOT rejected THEN RAISE EXCEPTION 'Person accepted as parent'; END IF;
  END IF;
  rejected:=false; BEGIN
    INSERT INTO public.company_branches(organization_id,company_lead_id,name,country_code) VALUES(gen_random_uuid(),parent.id,'Outra organização','US');
  EXCEPTION WHEN raise_exception OR foreign_key_violation THEN rejected:=true; END;
  IF NOT rejected THEN RAISE EXCEPTION 'Cross-organization parent accepted'; END IF;
  SELECT * INTO customer FROM public.customers WHERE organization_id=parent.organization_id AND record_type='company' AND tipo='PJ' LIMIT 1;
  IF customer.id IS NOT NULL THEN
    INSERT INTO public.company_branches(organization_id,customer_id,name,tax_id,country_code,city,region) VALUES(parent.organization_id,customer.id,'Unidade internacional','EIN local de teste','US','Austin','TX');
  END IF;
  DELETE FROM public.company_branches WHERE id=branch;
  IF EXISTS(SELECT 1 FROM public.company_branches WHERE id=branch) THEN RAISE EXCEPTION 'Delete failed'; END IF;
END $$;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  IF EXISTS(SELECT 1 FROM public.company_branches) THEN RAISE EXCEPTION 'RLS exposed branches without membership'; END IF;
END $$;
RESET ROLE;
SELECT true AS branch_database_checks_passed;
ROLLBACK;
