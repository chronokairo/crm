'use client';

import React, { useEffect, useState } from 'react';
import { Button, KpiCard, Badge, useToastNotifications } from '@chronokairo/ui';

import { ContatoItem, DEFAULT_REAL_CONTACTS } from '@/domains/crm/ui/data/contacts-data';
import { ContactDetailPanel } from './contact-detail-panel';
import { contactsApi } from '@/domains/crm/application/contacts.api';
import { Icon } from '@chronokairo/ui';
import { Icon as UiSvgIcon } from '@chronokairo/ui';


export const CrmContatosLayout: React.FC = () => {
  const [contacts, setContacts] = useState<ContatoItem[]>(DEFAULT_REAL_CONTACTS);
  const [selectedContact, setSelectedContact] = useState<ContatoItem | null>(DEFAULT_REAL_CONTACTS[0]);
  const [activeFilter, setActiveFilter] = useState<'all' | 'clients' | 'leads'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const { addNotification } = useToastNotifications();

  const loadContacts = async (notify = false) => {
    setLoading(true);
    try {
      const loaded = await contactsApi.list();
      if (loaded.length > 0) {
        setContacts(loaded);
        setSelectedContact((prev) => prev ?? loaded[0]);
        if (notify) addNotification(`Contatos sincronizados (${loaded.length})`, 'success');
      }
    } catch (err) {
      console.warn('Usando contatos locais:', err);
      if (notify) addNotification('Supabase indisponível — usando dados locais', 'warning');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = contactsApi.subscribe((loaded) => {
      if (loaded.length > 0) setContacts(loaded);
    });
    return unsubscribe;
  }, []);

  const filteredContacts = contacts.filter((c) => {
    const matchesFilter = activeFilter === 'all' ? true : activeFilter === 'clients' ? c.tipo.includes('Cliente') : c.tipo.includes('Lead');
    const q = searchTerm.toLowerCase();
    const matchesSearch = c.nome.toLowerCase().includes(q) || c.empresa.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.telefone.includes(searchTerm);
    return matchesFilter && matchesSearch;
  });

  const clientCount = contacts.filter((c) => c.tipo.includes('Cliente')).length;
  const leadCount = contacts.filter((c) => c.tipo.includes('Lead')).length;

  return (
    <div className="bg-background text-primary font-sans h-screen w-full flex overflow-hidden">

      <div className="flex-1 flex flex-col h-screen overflow-hidden bg-background min-w-0">

        <main className="flex-1 p-4 md:p-6 overflow-y-auto bg-background flex flex-col gap-5">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div>
              <div className="flex items-center gap-2 text-on-surface-variant text-xs tabular-nums mb-1">
                <span className="font-bold">CRM</span>
                <Icon name="ChevronRight" size={14} />
                <span className="text-primary font-bold">Contatos Reais</span>
              </div>
              <h2 className="font-bold text-xl text-primary flex items-center gap-2">
                <span>Agenda de Contatos B2B</span>
                <Badge variant="default">{contacts.length} Contatos Mapeados</Badge>
              </h2>
              <p className="text-xs text-on-surface-variant font-sans mt-0.5">Pontos de contato oficiais, WhatsApp, e-mails e decisores de clientes e leads de Manaus.</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => void loadContacts(true)} disabled={loading}>
                <UiSvgIcon name="RotateCw" size="1em" className={`text-[16px] ${loading ? 'animate-spin' : ''}`} />Sincronizar
              </Button>
              <Button size="sm">
                <Icon name="UserPlus" size={16} />Novo Contato
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-gutter">
            <KpiCard title="Total de Contatos" value={`${contacts.length}`} subtitle="100% Contatos de Manaus - AM" icon="Users" />
            <KpiCard title="Contatos com E-mail" value={`${contacts.length}`} subtitle="100% Validados" icon="Mail" />
            <KpiCard title="WhatsApp & Telefone" value={`${contacts.length}`} subtitle="100% Prontos para Abordagem" icon="Phone" />
            <KpiCard title="Clientes vs. Leads" value={`${clientCount} / ${leadCount}`} subtitle={`${clientCount} Contas • ${leadCount} Prospecções`} icon="ArrowRightLeft" />
          </div>

          <div className="flex flex-1 gap-4 min-h-0 overflow-hidden">
            <div className="flex-1 bg-surface border border-outline-variant/60 rounded-2xl overflow-hidden flex flex-col shadow-2xs">
              <div className="min-h-12 border-b border-outline-variant/60 bg-surface flex flex-wrap items-center gap-2 px-4 py-2 justify-between shrink-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs text-on-surface-variant tabular-nums uppercase font-bold">Filtro:</span>
                  <div className="flex gap-1 bg-surface-container-low p-0.5 rounded-lg border border-outline-variant/40">
                    {([
                      { key: 'all' as const, label: `Todos (${contacts.length})` },
                      { key: 'clients' as const, label: `Clientes (${clientCount})` },
                      { key: 'leads' as const, label: `Leads B2B (${leadCount})` },
                    ]).map((f) => (
                      <button key={f.key} onClick={() => setActiveFilter(f.key)} className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${activeFilter === f.key ? 'bg-primary text-on-primary shadow-2xs font-bold' : 'text-on-surface-variant hover:text-primary hover:bg-surface-container'}`}>{f.label}</button>
                    ))}
                  </div>
                </div>
                <input type="text" placeholder="Buscar por nome, empresa ou telefone…" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="h-8 px-3 rounded-lg bg-surface-container-low border border-outline-variant text-xs outline-none focus:border-primary font-sans w-full sm:w-64" />
              </div>

              <div className="overflow-x-auto flex-1">
                <table className="w-full text-left border-collapse min-w-[850px]">
                  <thead>
                    <tr className="border-b border-outline-variant/40 bg-surface-container-low/70 text-xs text-on-surface-variant tabular-nums uppercase font-bold">
                      <th className="py-3 px-4">Nome / Ponto de Contato</th>
                      <th className="py-3 px-4">Cargo / Função</th>
                      <th className="py-3 px-4">Empresa</th>
                      <th className="py-3 px-4">E-mail</th>
                      <th className="py-3 px-4">Telefone</th>
                      <th className="py-3 px-4">Tipo</th>
                    </tr>
                  </thead>
                  <tbody className="text-xs font-sans">
                    {filteredContacts.map((c) => {
                      const isSelected = selectedContact?.id === c.id;
                      const isClient = c.tipo.includes('Cliente');
                      return (
                        <tr key={c.id} onClick={() => setSelectedContact(c)} className={`border-b border-outline-variant/30 hover:bg-surface-container-low/60 transition-colors cursor-pointer ${isSelected ? 'bg-surface-container font-medium' : ''}`}>
                          <td className="py-3.5 px-4 font-bold text-primary">{c.nome}</td>
                          <td className="py-3.5 px-4 text-on-surface-variant font-medium">{c.cargo}</td>
                          <td className="py-3.5 px-4 font-semibold text-primary">{c.empresa}</td>
                          <td className="py-3.5 px-4 tabular-nums text-primary truncate max-w-[200px]">{c.email}</td>
                          <td className="py-3.5 px-4 tabular-nums text-on-surface-variant">{c.telefone}</td>
                          <td className="py-3.5 px-4">
                            <Badge variant={isClient ? 'default' : 'secondary'}>{c.tipo}</Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {selectedContact && <ContactDetailPanel contact={selectedContact} />}
          </div>
        </main>
      </div>

    </div>
  );
};