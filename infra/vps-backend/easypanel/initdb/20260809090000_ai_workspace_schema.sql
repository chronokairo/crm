-- ==============================================================================
-- CHRONOKAIRO ERP — MIGRATION DO AI WORKSPACE E CAPABILITY REQUESTS (HARDENED RLS)
-- ==============================================================================

-- 1. CONVERSAS DO AI WORKSPACE (AI CONVERSATIONS)
CREATE TABLE IF NOT EXISTS public.ai_conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id),
  title text NOT NULL DEFAULT 'Nova Conversa com ChronoKairo IA',
  status text NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Archived')),
  contract_version text NOT NULL DEFAULT 'v1',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_org ON public.ai_conversations(organization_id);
CREATE INDEX IF NOT EXISTS idx_ai_conversations_user ON public.ai_conversations(user_id);
ALTER TABLE public.ai_conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios gerenciam suas proprias conversas de IA"
  ON public.ai_conversations FOR ALL
  USING (auth.uid() = user_id AND public.is_org_member(organization_id));

-- 2. MENSAGENS DO CHAT DA IA (AI MESSAGES)
CREATE TABLE IF NOT EXISTS public.ai_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES public.ai_conversations(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user', 'assistant', 'system', 'tool')),
  content text NOT NULL,
  tool_calls jsonb,
  tool_results jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ai_messages_conv ON public.ai_messages(conversation_id);
ALTER TABLE public.ai_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios acessam mensagens de suas conversas"
  ON public.ai_messages FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.ai_conversations c
      WHERE c.id = conversation_id
        AND c.user_id = auth.uid()
        AND c.organization_id = public.ai_messages.organization_id
    )
  );

-- 3. SOLICITAÇÕES DE CAPACIDADE E AÇÃO PROPOSTAS (AI CAPABILITY REQUESTS)
CREATE TABLE IF NOT EXISTS public.ai_capability_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  conversation_id uuid REFERENCES public.ai_conversations(id) ON DELETE SET NULL,
  user_id uuid NOT NULL REFERENCES auth.users(id),
  action_type text NOT NULL,
  target_entity text NOT NULL,
  proposed_changes jsonb NOT NULL,
  status text NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected', 'Executed', 'Failed')),
  approved_at timestamptz,
  executed_at timestamptz,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_ai_capabilities_org ON public.ai_capability_requests(organization_id);
CREATE INDEX IF NOT EXISTS idx_ai_capabilities_user ON public.ai_capability_requests(user_id);
ALTER TABLE public.ai_capability_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuarios gerenciam suas solicitacoes de capacidade"
  ON public.ai_capability_requests FOR ALL
  USING (auth.uid() = user_id AND public.is_org_member(organization_id));

-- TRIGGER DE UPDATED_AT
CREATE TRIGGER tr_ai_conversations_updated BEFORE UPDATE ON public.ai_conversations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
