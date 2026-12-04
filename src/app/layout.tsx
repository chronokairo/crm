import type { Metadata } from 'next';
import { Icon } from '@chronokairo/ui';
import './globals.css';

export const metadata: Metadata = {
  title: 'CRM — Chronokairo',
  description: 'Gestão comercial inteligente, oportunidades, clientes e propostas.',
};

const NAV_ITEMS = [
  { name: 'Dashboard', href: '/dashboard', icon: 'LayoutDashboard' },
  { name: 'Leads', href: '/leads', icon: 'UserPlus' },
  { name: 'Nova prospecção', href: '/leads/nova', icon: 'Plus' },
  { name: 'Pipeline', href: '/pipeline', icon: 'Kanban' },
  { name: 'Empresas', href: '/empresas', icon: 'Building2' },
  { name: 'Clientes', href: '/clientes', icon: 'Users' },
  { name: 'Oportunidades', href: '/oportunidades', icon: 'TrendingUp' },
  { name: 'Propostas', href: '/propostas', icon: 'FileText' },
] as const;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="light">
      <body className="bg-background text-foreground min-h-screen antialiased custom-scrollbar">
        <div className="flex h-screen">
          {/* Sidebar */}
          <aside className="hidden lg:flex flex-col w-64 border-r border-border bg-card">
            <div className="p-6">
              <h1 className="text-xl font-semibold tracking-tight">CRM</h1>
              <p className="text-xs text-muted-foreground mt-1">Chronokairo</p>
            </div>
            <nav className="flex-1 px-3 py-2 space-y-1">
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.name}
                  href={item.href}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
                >
                  <Icon name={item.icon} size={20} aria-hidden="true" />
                  {item.name}
                </a>
              ))}
            </nav>
          </aside>

          {/* Main content */}
          <main className="flex-1 overflow-y-auto p-6 lg:p-8">
            <div className="mb-8 animate-fade-in-up">{children}</div>
          </main>
        </div>
      </body>
    </html>
  );
}
