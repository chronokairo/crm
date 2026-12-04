"use client";

import React, { useState, useEffect } from "react";
import { supabase } from "@/shared/database";
import { useOrganization } from "@/domains/crm/ui/providers/OrganizationProvider";
import { Icon as UiSvgIcon } from '@chronokairo/ui';


interface CatalogItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  billing_type: string;
  price: number;
  margin: string;
  status: string;
}

export default function CatalogPage({ kind }: { kind: "produto" | "servico" }) {
  const { currentOrganizationId } = useOrganization();
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const isProduto = kind === "produto";
  const title = isProduto ? "Produtos (SaaS Recorrente)" : "Serviços (Implementação & Consultoria)";
  const crumb = isProduto ? "Produtos" : "Serviços";

  useEffect(() => {
    if (!currentOrganizationId) return;
    setLoading(true);
    // crm_products ainda não existe nos tipos gerados do SDK — consulta não-tipada
    const db = supabase as unknown as { from: (t: string) => any };
    db.from("crm_products")
      .select("id,sku,name,category,billing_type,price,margin,status")
      .eq("organization_id", currentOrganizationId)
      .eq("kind", kind)
      .order("price", { ascending: false })
      .then(({ data }: { data: CatalogItem[] | null }) => {
        setItems(data ?? []);
        setLoading(false);
      });
  }, [currentOrganizationId, kind]);

  const filtered = items.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase())
  );

  const ativos = items.filter((i) => i.status === "Ativo");
  const soma = ativos.reduce((acc, i) => acc + Number(i.price), 0);
  const margemMedia = ativos.length
    ? Math.round(
        ativos.reduce((acc, i) => acc + parseInt(i.margin) || acc, 0) / ativos.length
      )
    : 0;
  const media = ativos.length ? soma / ativos.length : 0;

  const fmt = (v: number) =>
    "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="flex flex-col gap-5 min-w-0">
      {/* HEADER */}
      <div>
        <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--on-surface-variant)] mb-1">
          <span>Catálogo</span>
          <span>/</span>
          <span className="font-bold text-[var(--primary)]">{crumb}</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">{title}</h1>
        <p className="text-xs text-[var(--on-surface-variant)]">
          {isProduto
            ? "Módulos SaaS recorrentes da Chronokairo — dados vivos do catálogo no banco."
            : "Serviços de implementação e consultoria — dados vivos do catálogo no banco."}
        </p>
      </div>

      {/* METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
          <span className="text-[11px] tabular-nums text-[var(--on-surface-variant)] block">
            {crumb} Ativos
          </span>
          <span className="text-2xl font-bold text-[var(--on-surface)] mt-1 block tabular-nums">
            {ativos.length}
          </span>
          <span className="text-[10px] text-foreground tabular-nums mt-1 block">
            Prontos para inclusão em propostas
          </span>
        </div>
        <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
          <span className="text-[11px] tabular-nums text-[var(--on-surface-variant)] block">
            {isProduto ? "MRR Potencial (soma)" : "Ticket Médio"}
          </span>
          <span className="text-2xl font-bold text-[var(--on-surface)] mt-1 block tabular-nums">
            {isProduto ? fmt(soma) : fmt(media)}
          </span>
          <span className="text-[10px] text-foreground tabular-nums mt-1 block">
            {isProduto ? "Se todos os módulos ativos fossem contratados" : "Preço médio dos serviços ativos"}
          </span>
        </div>
        <div className="p-4 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
          <span className="text-[11px] tabular-nums text-[var(--on-surface-variant)] block">
            Margem Bruta Média
          </span>
          <span className="text-2xl font-bold text-[var(--on-surface)] mt-1 block tabular-nums">
            {margemMedia}%
          </span>
          <span className="text-[10px] text-[var(--primary)] tabular-nums mt-1 block">
            Alta alavancagem de software próprio
          </span>
        </div>
      </div>

      {/* TABLE */}
      <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] overflow-hidden">
        <div className="p-3 border-b border-[var(--outline)] flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <UiSvgIcon name="Search" size="1em" className="text-sm absolute left-3 top-2.5 text-[var(--on-surface-variant)]" />
            <input
              type="text"
              placeholder="Buscar por nome ou SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg bg-[var(--surface-container)] border border-[var(--outline)] text-[var(--on-surface)] placeholder-[var(--on-surface-variant)] outline-none focus:border-[var(--primary)]"
            />
          </div>
          <span className="text-xs tabular-nums text-[var(--on-surface-variant)]">
            {loading ? "carregando..." : `${filtered.length} itens listados`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--outline)] bg-[var(--surface-container-low)] text-[var(--on-surface-variant)] tabular-nums text-[11px]">
              <tr>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">Categoria</th>
                <th className="px-4 py-3">Modelo de Cobrança</th>
                <th className="px-4 py-3 tabular-nums">Preço Base</th>
                <th className="px-4 py-3 tabular-nums">Margem</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--outline)]">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-[var(--surface-container)] transition-colors">
                  <td className="px-4 py-3 tabular-nums font-bold text-[11px] text-[var(--primary)]">
                    {item.sku}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[var(--on-surface)]">{item.name}</td>
                  <td className="px-4 py-3 tabular-nums text-[var(--on-surface-variant)]">
                    <span className="px-2 py-0.5 rounded bg-[var(--surface-container-high)] text-[10px]">
                      {item.category}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[var(--on-surface)]">{item.billing_type}</td>
                  <td className="px-4 py-3 tabular-nums font-bold text-[var(--on-surface)]">
                    {fmt(Number(item.price))}
                  </td>
                  <td className="px-4 py-3 tabular-nums font-bold text-foreground">{item.margin}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums bg-foreground/15 text-foreground border border-foreground/30">
                      {item.status}
                    </span>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-xs tabular-nums text-[var(--on-surface-variant)]">
                    Nenhum {crumb.toLowerCase()} no catálogo ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
