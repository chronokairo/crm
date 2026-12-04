import React from 'react';
import type { ContatoItem } from '../data/contacts-data';
import { Icon } from '@chronokairo/ui';

interface ContactDetailPanelProps {
  contact: ContatoItem;
}

export function ContactDetailPanel({ contact }: ContactDetailPanelProps) {
  return (
    <aside className="hidden xl:flex w-84 bg-surface border border-outline-variant/60 rounded-2xl flex-col overflow-hidden shrink-0 shadow-2xs p-4 gap-4">
      <div className="border-b border-outline-variant/60 pb-3">
        <span className="text-[10px] tabular-nums font-bold uppercase text-on-surface-variant bg-surface-container px-2 py-0.5 rounded-md">{contact.tipo}</span>
        <h3 className="font-bold text-base text-primary mt-2">{contact.nome}</h3>
        <p className="text-xs text-on-surface-variant font-medium mt-0.5">{contact.cargo}</p>
      </div>

      <div className="space-y-3 text-xs">
        <Field label="Empresa Vinculada" value={contact.empresa} />
        <div>
          <span className="tabular-nums text-on-surface-variant uppercase font-bold text-[10px] block">E-mail</span>
          <a href={`mailto:${contact.email}`} className="text-primary tabular-nums hover:underline">{contact.email}</a>
        </div>
        <Field label="Telefone Corporativo" value={contact.telefone} mono />
        <div>
          <span className="tabular-nums text-on-surface-variant uppercase font-bold text-[10px] block">Localização</span>
          <span className="text-primary">{contact.cidade}{contact.endereco ? ` • ${contact.endereco}` : ''}</span>
        </div>
        <div className="p-2.5 rounded-xl bg-surface-container-low border border-outline-variant/40">
          <span className="tabular-nums text-on-surface-variant uppercase font-bold text-[10px] block mb-0.5">Segmento de Atuação</span>
          <div className="text-primary font-bold">{contact.segmento}</div>
          <div className="text-[11px] text-on-surface-variant tabular-nums mt-1">Última Interação: {contact.interacao}</div>
        </div>
      </div>

      <div className="mt-auto pt-3 border-t border-outline-variant/60 flex flex-col gap-2">
        <a href={`https://wa.me/55${contact.telefone.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="h-8.5 rounded-xl bg-foreground text-white font-bold text-xs hover:bg-foreground/90 transition-colors flex items-center justify-center gap-1.5 shadow-2xs">
          <Icon name="MessageSquare" size={16} />Conversar no WhatsApp
        </a>
        <div className="flex gap-2">
          <a href={`mailto:${contact.email}`} className="flex-1 h-8 rounded-xl bg-primary text-on-primary font-bold text-xs hover:opacity-90 transition-all flex items-center justify-center gap-1 shadow-2xs">
            <Icon name="Mail" size={14} />E-mail
          </a>
          <a href={`tel:${contact.telefone}`} className="flex-1 h-8 rounded-xl border border-outline-variant text-primary font-semibold text-xs hover:bg-surface-container transition-colors flex items-center justify-center gap-1">
            <Icon name="Phone" size={14} />Ligar
          </a>
        </div>
      </div>
    </aside>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <span className="tabular-nums text-on-surface-variant uppercase font-bold text-[10px] block">{label}</span>
      <span className={`text-primary font-bold ${mono ? 'tabular-nums' : ''}`}>{value}</span>
    </div>
  );
}
