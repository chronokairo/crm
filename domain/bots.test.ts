import { describe, it, expect } from "vitest";
import { CRM_BOTS } from "./bots";

describe("CRM Bots Domain", () => {
  it("contem os 4 bots requeridos", () => {
    expect(CRM_BOTS).toHaveLength(4);

    const names = CRM_BOTS.map((bot) => bot.name);
    expect(names).toContain("Gerente Comercial");
    expect(names).toContain("Prospecção");
    expect(names).toContain("Primeiro contato");
    expect(names).toContain("Follow-up");
  });

  it("cada bot possui id, slug, nome, descricao e status inicial", () => {
    for (const bot of CRM_BOTS) {
      expect(bot.id).toBeTruthy();
      expect(bot.slug).toBeTruthy();
      expect(bot.name).toBeTruthy();
      expect(bot.description).toBeTruthy();
      expect(bot.status).toBe("active");
      expect(bot.icon).toBeTruthy();
    }
  });

  it("possui as descricoes corretas para cada papel", () => {
    const gerente = CRM_BOTS.find((b) => b.id === "gerente-comercial");
    const prospeccao = CRM_BOTS.find((b) => b.id === "prospeccao");
    const primeiroContato = CRM_BOTS.find((b) => b.id === "primeiro-contato");
    const followUp = CRM_BOTS.find((b) => b.id === "follow-up");

    expect(gerente?.description).toBe(
      "Coordena o pipeline de vendas e acompanha metas da equipe.",
    );
    expect(prospeccao?.description).toBe(
      "Identifica e qualifica novos leads automaticamente.",
    );
    expect(primeiroContato?.description).toBe(
      "Realiza a abordagem inicial com prospects via mensagem.",
    );
    expect(followUp?.description).toBe(
      "Envia lembretes e acompanhamentos automáticos de oportunidades.",
    );
  });
});
