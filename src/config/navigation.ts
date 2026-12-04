import type { IconName } from '@chronokairo/ui';

export interface NavSubItem {
  id: string;
  name: string;
  icon: IconName;
  href: string;
  badge?: string;
}

export interface NavGroupItem {
  id: string;
  name: string;
  icon: IconName;
  items: NavSubItem[];
}

// Cockpit Comercial IA da ChronoKairo — as 14 capacidades de aquisição.
export const crmNavigationGroups: NavGroupItem[] = [
  {
    id: "comercial-ia",
    name: "Comercial IA",
    icon: "Rocket",
    items: [
      { id: "lead-discovery", name: "Lead Discovery", icon: "Compass", href: "/leads" },
      { id: "lead-enrichment", name: "Lead Enrichment", icon: "Search", href: "/leads/enrichment" },
      { id: "lead-scoring", name: "Lead Scoring", icon: "Award", href: "/comercial/scoring" },
      { id: "icp-analysis", name: "ICP Analysis", icon: "UserSearch", href: "/comercial/icp" },
      { id: "prospect-research", name: "Prospect Research", icon: "PieChart", href: "/prospect-research" },
      { id: "email-personalization", name: "Email Personalization", icon: "FileEdit", href: "/comercial/abordagens" },
      { id: "crm-automation", name: "CRM Automation", icon: "Bot", href: "/cadencias" },
      { id: "proposal-generation", name: "Proposal Generation", icon: "FileText", href: "/propostas" },
      { id: "sales-forecasting", name: "Sales Forecasting", icon: "TrendingUp", href: "/sales-forecast" },
      { id: "campaign-generation", name: "Campaign Generation", icon: "Megaphone", href: "/comercial/campanhas" },
      { id: "seo-intelligence", name: "SEO Intelligence", icon: "Search", href: "/marketing/seo" },
      { id: "customer-segmentation", name: "Customer Segmentation", icon: "PieChart", href: "/marketing/segmentacao" },
      { id: "follow-up-automation", name: "Follow-up Automation", icon: "Send", href: "/comercial/follow-ups" },
      { id: "conversion-analytics", name: "Conversion Analytics", icon: "Shuffle", href: "/comercial/conversoes" },
    ],
  },
];

// Lista linear para compatibilidade com cascas que esperam array simples
export const crmNavigation = crmNavigationGroups.flatMap((group) => group.items);

export function getActiveNavigationItem(
  pathname: string | null,
  items: NavSubItem[] = crmNavigation,
): NavSubItem | undefined {
  if (!pathname) return undefined;
  const path = pathname.replace(/\/+$/, '') || '/';
  const route = path === '/' ? '/pipeline' : path === '/clientes' ? '/empresas' : path;
  return items
    .filter((item) => route === item.href || (item.href !== '/' && item.href !== '/marketing' && route.startsWith(`${item.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0];
}
