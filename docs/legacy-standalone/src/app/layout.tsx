import type { Metadata } from 'next';
import './globals.css';
import { SessionProvider } from '@chronokairo/auth/client';
import { CrmAccessShell } from '@/ui/components/CrmAccessShell';
import { ThemeProvider } from '@chronokairo/ui';
import { NATIVE_DIAG_SCRIPT } from './native-diag';

export const metadata: Metadata = {
  title: 'CRM',
  description: 'Gestão comercial inteligente, oportunidades, clientes e propostas.',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className="dark">
      <head>
        <link rel="icon" href="/favicon.ico" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
        />
      </head>
      <body className="bg-[var(--background)] text-[var(--on-background)] min-h-screen antialiased">
        <script dangerouslySetInnerHTML={{ __html: NATIVE_DIAG_SCRIPT }} />
        <ThemeProvider>
          <SessionProvider>
            <CrmAccessShell>{children}</CrmAccessShell>
          </SessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
