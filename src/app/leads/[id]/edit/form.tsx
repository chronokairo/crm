'use client';

import { useState } from 'react';

function LeadEditForm({ initialLead }: { initialLead: any }) {
  const [status, setStatus] = useState(initialLead.status);
  const [email, setEmail] = useState(initialLead.email || '');
  const [phone, setPhone] = useState(initialLead.phone || '');
  const [segment, setSegment] = useState(initialLead.segment || '');
  const [tier, setTier] = useState(initialLead.tier || '');
  const [location, setLocation] = useState(initialLead.location || '');
  const [source, setSource] = useState(initialLead.source || '');
  const [approach, setApproach] = useState(initialLead.approach || '');
  const [notes, setNotes] = useState(initialLead.notes || '');
  const [estimatedValue, setEstimatedValue] = useState(
    initialLead.estimatedValue ? initialLead.estimatedValue.toString() : ''
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const leadId = initialLead.id;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const res = await fetch(`/api/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          phone,
          segment,
          tier,
          location,
          source,
          approach,
          notes,
          estimated_value: estimatedValue ? parseFloat(estimatedValue) : null,
          status,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage(data.error || 'Erro ao atualizar');
        return;
      }

      setMessage('Lead atualizado com sucesso!');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Erro inesperado');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Nome</label>
          <input
            type="text"
            defaultValue={initialLead.name}
            disabled
            className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50 disabled:bg-muted/50"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Empresa</label>
          <input
            type="text"
            defaultValue={initialLead.company}
            disabled
            className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring disabled:opacity-50 disabled:bg-muted/50"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">E-mail</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Telefone</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Segmento</label>
          <input
            type="text"
            value={segment}
            onChange={(e) => setSegment(e.target.value)}
            className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Tier</label>
          <select
            value={tier}
            onChange={(e) => setTier(e.target.value)}
            className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="">—</option>
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="C">C</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Localização</label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Fonte</label>
          <input
            type="text"
            value={source}
            onChange={(e) => setSource(e.target.value)}
            className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          >
            <option value="Novo">Novo</option>
            <option value="Em Contato">Em Contato</option>
            <option value="Qualificado">Qualificado</option>
            <option value="Desqualificado">Desqualificado</option>
            <option value="Convertido">Convertido</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Valor estimado (R$)</label>
          <input
            type="number"
            step="0.01"
            value={estimatedValue}
            onChange={(e) => setEstimatedValue(e.target.value)}
            className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Abordagem</label>
          <textarea
            value={approach}
            onChange={(e) => setApproach(e.target.value)}
            rows={3}
            className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-sm font-medium">Notas</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            className="rounded border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
          />
        </div>

        {message && (
          <div
            className={`p-3 rounded-md ${
              message.includes('sucesso')
                ? 'bg-muted border border-border text-foreground'
                : 'bg-muted border border-border text-foreground'
            }`}
          >
            {message}
          </div>
        )}

        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded bg-[#2563EB] text-white font-medium hover:bg-[#2563EB] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Salvando...' : 'Salvar alterações'}
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded bg-muted text-muted-foreground hover:bg-accent"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}

export default LeadEditForm;
