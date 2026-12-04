'use client';
import React, { useEffect, useState } from 'react';
import { reviewDraftsRepository, type ReviewDraft, type ReviewDraftsRepository } from '@/domains/crm/infra/supabase/review-drafts.repository';

export function ReviewedOutreachDrafts({ organizationId, repository = reviewDraftsRepository }: {
  organizationId: string | null;
  repository?: Pick<ReviewDraftsRepository, 'list'>;
}) {
  const [state, setState] = useState<{ org: string; rows: ReviewDraft[]; error?: string } | null>(null);
  const [copied, setCopied] = useState('');
  useEffect(() => {
    let cancelled = false;
    setCopied('');
    if (organizationId) repository.list(organizationId).then(rows => {
      if (!cancelled) setState({ org: organizationId, rows });
    }).catch(() => {
      if (!cancelled) setState({ org: organizationId, rows: [], error: 'Não foi possível carregar os rascunhos revisados.' });
    });
    return () => { cancelled = true; };
  }, [organizationId, repository]);
  if (!organizationId || state?.org !== organizationId) return null;
  if (state.error) return <p role="alert">{state.error}</p>;
  if (!state.rows.length) return null;
  return <section aria-label="Rascunhos legados revisados" className="rounded-xl border border-[var(--outline)] bg-[var(--surface-container)] p-4 space-y-3">
    <h2 className="text-sm font-semibold">Rascunhos revisados ({state.rows.length}) — primeiro contato</h2>
    <p className="text-xs text-[var(--on-surface-variant)]">Não enviados e sem follow-up agendado. Duplicatas foram separadas, não apagadas. Confira o destinatário e o histórico da caixa antes de aprovar qualquer envio.</p>
    <a href="/comercial/email/" className="text-sm underline text-[var(--primary)]">Abrir e-mail no CRM</a>
    {copied && <p role="status" className="text-xs">{copied}</p>}
    {state.rows.map(draft => <details key={draft.id} className="rounded-lg border border-[var(--outline)] p-3">
      <summary className="cursor-pointer text-sm font-medium">{draft.company}</summary>
      <p className="text-xs mt-2">Destinatário a validar: {draft.email || 'Não cadastrado'}</p>
      <p className="text-xs mt-2 font-semibold">{draft.summary}</p>
      <pre className="whitespace-pre-wrap break-words text-xs my-3 font-sans">{draft.details}</pre>
      <button type="button" className="text-xs underline" onClick={async () => {
        try { await navigator.clipboard.writeText(draft.details); setCopied(`Mensagem de ${draft.company} copiada. Nenhum e-mail foi enviado.`); }
        catch { setCopied('Não foi possível copiar. Selecione o texto acima manualmente.'); }
      }}>Copiar mensagem</button>
    </details>)}
  </section>;
}
