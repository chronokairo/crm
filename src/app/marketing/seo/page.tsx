"use client";

import React from "react";
import { Icon } from '@chronokairo/ui';
import { Icon as UiSvgIcon } from '@chronokairo/ui';


const KEYWORDS = [
  { kw: "automação B2B Manaus", intencao: "comercial", dif: "média" },
  { kw: "software para clínica de medicina do trabalho", intencao: "comercial alta", dif: "média" },
  { kw: "sistema ASO digital", intencao: "comercial alta", dif: "baixa" },
  { kw: "integração de sistemas Manaus", intencao: "comercial", dif: "baixa" },
  { kw: "hiperautomação com governança", intencao: "institucional", dif: "alta" },
  { kw: "desenvolvimento de software sob medida Manaus", intencao: "comercial", dif: "alta" },
  { kw: "agentes de IA para empresas", intencao: "institucional", dif: "alta" },
  { kw: "portal do aluno automação matrícula", intencao: "comercial alta", dif: "média" },
  { kw: "n8n consultoria Brasil", intencao: "comercial", dif: "alta" },
  { kw: "CRM para escolas privadas", intencao: "comercial", dif: "média" },
];

const CHECKLIST = [
  { item: "sitemap.xml + robots.txt no chronokairo.com.br", feito: true },
  { item: "Google Search Console + GA4 vinculados", feito: true },
  { item: "Schema.org: Organization + Service (rich results)", feito: false },
  { item: "Core Web Vitals: LCP < 2.5s nas páginas-chave", feito: false },
  { item: "Blog técnico: 2 posts/mês com os cases (WorkMed, etc.)", feito: false },
  { item: "Backlinks locais: entidades de Manaus/AM e diretórios B2B", feito: false },
  { item: "Página de destino por ICP (/saude-ocupacional, /educacao)", feito: false },
];

export default function SeoIntelligencePage() {
  return (
    <div className="flex flex-col gap-5 min-w-0">
      <div>
        <div className="flex items-center gap-2 text-xs tabular-nums text-[var(--on-surface-variant)] mb-1">
          <span>Marketing</span>
          <span>/</span>
          <span className="font-bold text-[var(--primary)]">SEO Intelligence</span>
        </div>
        <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">
          Inteligência de SEO — chronokairo.com.br
        </h1>
        <p className="text-xs text-[var(--on-surface-variant)]">
          Palavras-alvo priorizadas por intenção comercial e o checklist técnico de consolidação.
        </p>
      </div>

      <div className="rounded-xl border border-[var(--outline)] bg-[var(--surface)] overflow-hidden">
        <div className="p-3 border-b border-[var(--outline)] text-xs tabular-nums text-[var(--on-surface-variant)]">
          {KEYWORDS.length} keywords-alvo priorizadas
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--outline)] bg-[var(--surface-container-low)] text-[var(--on-surface-variant)] tabular-nums text-[11px]">
              <tr>
                <th className="px-4 py-3">Palavra-chave</th>
                <th className="px-4 py-3">Intenção</th>
                <th className="px-4 py-3">Dificuldade estimada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--outline)]">
              {KEYWORDS.map((k) => (
                <tr key={k.kw} className="hover:bg-[var(--surface-container)] transition-colors">
                  <td className="px-4 py-3 font-semibold text-[var(--on-surface)]">{k.kw}</td>
                  <td className="px-4 py-3 tabular-nums text-[var(--on-surface-variant)]">{k.intencao}</td>
                  <td className="px-4 py-3 tabular-nums">
                    <span
                      className={
                        k.dif === "baixa"
                          ? "text-foreground"
                          : k.dif === "média"
                            ? "text-foreground"
                            : "text-foreground"
                      }
                    >
                      {k.dif}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="p-5 rounded-xl bg-[var(--surface-container)] border border-[var(--outline)]">
        <h3 className="text-sm font-bold text-[var(--on-surface)] mb-3 flex items-center gap-2">
          <Icon name="ClipboardList" className="text-[var(--primary)] text-base" />
          Checklist técnico
        </h3>
        <ul className="space-y-2">
          {CHECKLIST.map((c) => (
            <li key={c.item} className="flex items-center gap-2 text-xs text-[var(--on-surface)]">
              <UiSvgIcon name={c.feito ? "CheckCircle" : "Circle"} size="1em" className={`text-base ${
                  c.feito ? "text-foreground" : "text-[var(--on-surface-variant)]"
                }`} />
              {c.item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
