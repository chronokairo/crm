import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import CrmModule from "./App";

describe("CrmModule (App)", () => {
  it("renderiza BotsSection quando a secao e 'bots'", () => {
    render(<CrmModule section="bots" />);
    expect(screen.getByText("Bots Comerciais")).toBeInTheDocument();
    expect(screen.getByText("Gerente Comercial")).toBeInTheDocument();
    expect(screen.getByText("Prospecção")).toBeInTheDocument();
    expect(screen.getByText("Primeiro contato")).toBeInTheDocument();
    expect(screen.getByText("Follow-up")).toBeInTheDocument();
  });

  it("renderiza BotsSection com bot selecionado em sub-rota 'bots/:slug'", () => {
    render(<CrmModule section="bots/prospeccao" />);
    expect(screen.getByText("Bot: Prospecção")).toBeInTheDocument();
    expect(screen.getByText("Voltar para todos os bots")).toBeInTheDocument();
  });

  it("renderiza ModulePlaceholder para outras secoes do CRM", () => {
    render(<CrmModule section="pipeline" />);
    expect(screen.getByText("CRM — Pipeline")).toBeInTheDocument();
    expect(screen.queryByText("Bots Comerciais")).not.toBeInTheDocument();
  });
});
