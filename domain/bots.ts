export type BotStatus = "active" | "inactive";

export interface CrmBot {
  id: string;
  slug: string;
  name: string;
  description: string;
  status: BotStatus;
  icon: "Briefcase" | "Search" | "Send" | "RefreshCw" | "Sparkles";
}

export const CRM_BOTS: readonly CrmBot[] = [
  {
    id: "gerente-comercial",
    slug: "gerente-comercial",
    name: "Gerente Comercial",
    description: "Coordena o pipeline de vendas e acompanha metas da equipe.",
    status: "active",
    icon: "Briefcase",
  },
  {
    id: "prospeccao",
    slug: "prospeccao",
    name: "Prospecção",
    description: "Identifica e qualifica novos leads automaticamente.",
    status: "active",
    icon: "Search",
  },
  {
    id: "primeiro-contato",
    slug: "primeiro-contato",
    name: "Primeiro contato",
    description: "Realiza a abordagem inicial com prospects via mensagem.",
    status: "active",
    icon: "Send",
  },
  {
    id: "follow-up",
    slug: "follow-up",
    name: "Follow-up",
    description: "Envia lembretes e acompanhamentos automáticos de oportunidades.",
    status: "active",
    icon: "RefreshCw",
  },
] as const;
