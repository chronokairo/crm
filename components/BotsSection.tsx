"use client";

import { useId, useState } from "react";
import Link from "next/link";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Icon,
  Switch,
  type IconName,
} from "@/lib/ui";
import { CRM_BOTS, type CrmBot, type BotStatus } from "../domain/bots";

export interface BotsSectionProps {
  selectedBotSlug?: string;
}

export default function BotsSection({ selectedBotSlug }: BotsSectionProps) {
  const [bots, setBots] = useState<CrmBot[]>(() => [...CRM_BOTS]);
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const baseId = useId();

  const handleToggleStatus = (id: string) => {
    setBots((prev) =>
      prev.map((bot) => {
        if (bot.id !== id) return bot;
        const newStatus: BotStatus =
          bot.status === "active" ? "inactive" : "active";
        return { ...bot, status: newStatus };
      }),
    );
  };

  const activeCount = bots.filter((b) => b.status === "active").length;
  const totalCount = bots.length;

  const visibleBots = bots.filter((bot) => {
    if (filter === "active") return bot.status === "active";
    if (filter === "inactive") return bot.status === "inactive";
    return true;
  });

  const selectedBot = selectedBotSlug
    ? bots.find((b) => b.slug === selectedBotSlug)
    : undefined;

  return (
    <div className="flex flex-col gap-6">
      {/* Cabecalho da secao */}
      <div className="flex flex-col gap-4 border-b border-border pb-5">
        {selectedBot && (
          <div>
            <Link
              href="/tenant/crm/bots/"
              className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground rounded"
            >
              <Icon name="ArrowLeft" size={14} />
              <span>Voltar para todos os bots</span>
            </Link>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-semibold tracking-tight text-foreground">
                {selectedBot ? `Bot: ${selectedBot.name}` : "Bots Comerciais"}
              </h2>
              <Badge tone="neutral">
                {activeCount} de {totalCount} ativos
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {selectedBot
                ? selectedBot.description
                : "Assistentes inteligentes integrados ao pipeline de vendas e relacionamento com clientes."}
            </p>
          </div>

          {!selectedBot && (
            <div className="flex items-center gap-1.5 self-start sm:self-auto">
              <Button
                variant={filter === "all" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter("all")}
                aria-pressed={filter === "all"}
              >
                Todos ({totalCount})
              </Button>
              <Button
                variant={filter === "active" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter("active")}
                aria-pressed={filter === "active"}
              >
                Ativos ({activeCount})
              </Button>
              <Button
                variant={filter === "inactive" ? "default" : "outline"}
                size="sm"
                onClick={() => setFilter("inactive")}
                aria-pressed={filter === "inactive"}
              >
                Inativos ({totalCount - activeCount})
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Grid de bots */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleBots.map((bot) => {
          const isActive = bot.status === "active";
          const isSelected = selectedBot?.id === bot.id;
          const switchId = `${baseId}-switch-${bot.id}`;

          return (
            <Card
              key={bot.id}
              className={`flex flex-col justify-between transition-colors ${
                isSelected
                  ? "ring-2 ring-foreground border-foreground"
                  : "border-border hover:border-foreground/30"
              }`}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-muted/30 text-foreground">
                      <Icon name={bot.icon as IconName} size={20} />
                    </div>
                    <div>
                      <CardTitle className="text-base font-medium text-foreground">
                        {bot.name}
                      </CardTitle>
                      <div className="mt-1">
                        <Badge
                          tone="neutral"
                          variant={isActive ? "secondary" : "outline"}
                        >
                          {isActive ? "Ativo" : "Inativo"}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/tenant/crm/bots/${bot.slug}/`}
                    className="text-xs text-muted-foreground hover:text-foreground inline-flex items-center gap-1 transition-colors p-1 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground"
                    title={`Ver detalhes de ${bot.name}`}
                    aria-label={`Ver detalhes de ${bot.name}`}
                  >
                    <Icon name="ExternalLink" size={14} />
                  </Link>
                </div>

                <CardDescription className="mt-3 text-sm text-muted-foreground leading-relaxed">
                  {bot.description}
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-0">
                <div className="rounded-lg border border-border/60 bg-muted/10 p-3 text-xs text-muted-foreground flex flex-col gap-1.5">
                  <div className="flex items-center justify-between">
                    <span>Identificador:</span>
                    <span className="tabular-nums text-foreground font-medium">
                      {bot.slug}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Modo de execução:</span>
                    <span className="text-foreground font-medium">
                      Automático
                    </span>
                  </div>
                </div>
              </CardContent>

              <CardFooter className="pt-3 border-t border-border flex items-center justify-between">
                <label
                  htmlFor={switchId}
                  className="text-xs font-medium text-foreground cursor-pointer select-none"
                >
                  {isActive ? "Bot em execução" : "Bot pausado"}
                </label>
                <div className="flex items-center gap-2">
                  <Switch
                    id={switchId}
                    checked={isActive}
                    onCheckedChange={() => handleToggleStatus(bot.id)}
                    aria-label={`Alternar status do bot ${bot.name}`}
                  />
                </div>
              </CardFooter>
            </Card>
          );
        })}
      </div>

      {visibleBots.length === 0 && (
        <div className="rounded-2xl border border-border p-8 text-center">
          <p className="text-sm text-muted-foreground">
            Nenhum bot encontrado com o filtro selecionado.
          </p>
        </div>
      )}
    </div>
  );
}
