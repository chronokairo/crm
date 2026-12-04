"use client";

import { ModulePlaceholder } from "../shared/ModulePlaceholder";
import BotsSection from "./components/BotsSection";

export interface CrmModuleProps {
  section?: string;
}

const SECTION_LABELS: Record<string, string> = {
  "sala-do-time": "Sala do Time",
  extracao: "Extração",
  pipeline: "Pipeline",
  contatos: "Contatos",
  conversas: "Conversas",
  bots: "Bots",
  "bots/gerente-comercial": "Gerente Comercial",
  "bots/prospeccao": "Prospecção",
  "bots/primeiro-contato": "Primeiro contato",
  "bots/follow-up": "Follow-up",
};

export default function CrmModule({ section }: CrmModuleProps) {
  const key = section ?? "sala-do-time";

  if (key === "bots") {
    return <BotsSection />;
  }

  if (key.startsWith("bots/")) {
    const botSlug = key.replace(/^bots\//, "");
    return <BotsSection selectedBotSlug={botSlug} />;
  }

  const title =
    SECTION_LABELS[key] ??
    key.replace(/[/-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <ModulePlaceholder
      title={`CRM — ${title}`}
      description="Módulo CRM em migração para o super app. A navegação da sidebar já está integrada; as telas serão conectadas progressivamente mantendo este layout e o design system do site."
    />
  );
}
