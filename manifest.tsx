import type { ModuleManifest } from "../types";
import CrmModule from "./App";

function route(path: string) {
  const Section = () => <CrmModule section={path} />;
  Section.displayName = `CrmSection_${path.replace(/[^a-zA-Z0-9]+/g, "_")}`;
  return { path, Component: Section };
}

export const manifest: ModuleManifest = {
  id: "crm",
  title: "CRM",
  description:
    "Gestão de leads, pipeline, contatos, conversas e bots comerciais.",
  icon: "Briefcase",
  product: "crm",
  minRole: "member",
  nav: [
    { label: "Sala do Time", icon: "Users", href: "sala-do-time" },
    { label: "Extração", icon: "Search", href: "extracao" },
    { label: "Pipeline", icon: "LayoutDashboard", href: "pipeline" },
    { label: "Contatos", icon: "Users", href: "contatos" },
    { label: "Conversas", icon: "Send", href: "conversas" },
    { label: "Bots", icon: "Sparkles", href: "bots" },
  ],
  routes: [
    route("sala-do-time"),
    route("extracao"),
    route("pipeline"),
    route("contatos"),
    route("conversas"),
    route("bots/gerente-comercial"),
    route("bots/prospeccao"),
    route("bots/primeiro-contato"),
    route("bots/follow-up"),
    route("bots"),
  ],
  Component: () => <CrmModule section="sala-do-time" />,
};
