import { describe, expect, it } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import BotsSection from "./BotsSection";

describe("BotsSection", () => {
  it("renderiza todos os 4 bots com seus nomes e descricoes", () => {
    render(<BotsSection />);

    expect(screen.getByText("Bots Comerciais")).toBeInTheDocument();
    expect(screen.getByText("Gerente Comercial")).toBeInTheDocument();
    expect(screen.getByText("Prospecção")).toBeInTheDocument();
    expect(screen.getByText("Primeiro contato")).toBeInTheDocument();
    expect(screen.getByText("Follow-up")).toBeInTheDocument();

    expect(
      screen.getByText(
        "Coordena o pipeline de vendas e acompanha metas da equipe.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Identifica e qualifica novos leads automaticamente."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Realiza a abordagem inicial com prospects via mensagem.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Envia lembretes e acompanhamentos automáticos de oportunidades.",
      ),
    ).toBeInTheDocument();
  });

  it("permite alternar o status do bot entre ativo e inativo", () => {
    render(<BotsSection />);

    const switchElement = screen.getByRole("switch", {
      name: "Alternar status do bot Gerente Comercial",
    });

    expect(switchElement).toBeChecked();

    fireEvent.click(switchElement);
    expect(switchElement).not.toBeChecked();

    fireEvent.click(switchElement);
    expect(switchElement).toBeChecked();
  });

  it("permite filtrar bots por status", () => {
    render(<BotsSection />);

    // Pausar um bot
    const switchElement = screen.getByRole("switch", {
      name: "Alternar status do bot Gerente Comercial",
    });
    fireEvent.click(switchElement);

    // Filtrar inativos
    const btnInativos = screen.getByRole("button", { name: /^Inativos/ });
    fireEvent.click(btnInativos);

    expect(screen.getByText("Gerente Comercial")).toBeInTheDocument();
    expect(screen.queryByText("Prospecção")).not.toBeInTheDocument();

    // Filtrar ativos
    const btnAtivos = screen.getByRole("button", { name: /^Ativos/ });
    fireEvent.click(btnAtivos);

    expect(screen.queryByText("Gerente Comercial")).not.toBeInTheDocument();
    expect(screen.getByText("Prospecção")).toBeInTheDocument();
    expect(screen.getByText("Primeiro contato")).toBeInTheDocument();
    expect(screen.getByText("Follow-up")).toBeInTheDocument();
  });

  it("renderiza visual de bot selecionado com link de volta", () => {
    render(<BotsSection selectedBotSlug="gerente-comercial" />);

    expect(screen.getByText("Bot: Gerente Comercial")).toBeInTheDocument();
    expect(screen.getByText("Voltar para todos os bots")).toBeInTheDocument();
  });
});
