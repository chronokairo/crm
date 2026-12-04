'use client';

import React from 'react';
import Link from 'next/link';
import { Icon } from '@chronokairo/ui';

export function LeadsHeader({ onCreate, onRefresh, disabled }: { onCreate: () => void; onRefresh: () => void; disabled?: boolean }) {
  return <header className="flex shrink-0 flex-col justify-between gap-4 sm:flex-row sm:items-center">
    <div>
      <p className="mb-1 text-[11px] font-medium uppercase tracking-widest text-on-surface-variant">Prospecção · Empresas</p>
      <h1 className="text-2xl font-semibold tracking-tight text-on-surface">Lead Discovery</h1>
      <p className="mt-1 text-sm text-on-surface-variant">Encontre as contas certas e organize sua próxima abordagem.</p>
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <button aria-label="Atualizar empresas" title="Atualizar empresas" onClick={onRefresh} disabled={disabled} className="rounded-lg border border-outline-variant/60 p-2.5 hover:bg-surface-container-low disabled:opacity-40"><Icon name="RefreshCw" size={15}/></button>
      <Link href="/prospect-research" className="inline-flex items-center gap-2 rounded-lg border border-outline-variant/60 px-3 py-2.5 text-xs font-medium hover:bg-surface-container-low"><Icon name="Search" size={14}/>Nova pesquisa</Link>
      <button onClick={onCreate} disabled={disabled} className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-xs font-semibold text-on-primary hover:opacity-90 disabled:opacity-40"><Icon name="Plus" size={15}/>Adicionar empresa</button>
    </div>
  </header>;
}
