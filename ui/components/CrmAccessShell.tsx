"use client";
import { usePathname } from 'next/navigation';
import { AuthGuard } from '@chronokairo/auth';
import { OrganizationProvider } from '@/domains/crm/ui/providers/OrganizationProvider';
import { CrmSidebar } from './CrmSidebar';
export function CrmAccessShell({children}:{children:React.ReactNode}) {
  const path = usePathname();
  if (path === '/proposta' || path === '/proposta/') return children;
  return <OrganizationProvider><AuthGuard appName="CRM" appIcon="Users"><CrmSidebar>{children}</CrmSidebar></AuthGuard></OrganizationProvider>;
}
