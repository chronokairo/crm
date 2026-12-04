import Link from 'next/link';
import { Icon } from '@chronokairo/ui';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-center p-4 bg-background text-foreground">
      <div className="p-8 rounded-2xl border border-neutral-800 bg-card max-w-md w-full space-y-4 shadow-xl">
        <Icon name="SearchX" className="text-4xl text-[#2563EB]" />
        <h2 className="text-xl font-bold text-neutral-100">Página Não Encontrada (404)</h2>
        <p className="text-xs text-neutral-400">A página ou recurso solicitado não foi localizado neste aplicativo.</p>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#2563EB] hover:bg-[#2563EB] text-white rounded-xl text-xs font-semibold transition-colors"
        >
          <Icon name="Home" className="text-sm" />
          Voltar ao Dashboard
        </Link>
      </div>
    </div>
  );
}
