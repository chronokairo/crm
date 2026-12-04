/**
 * Config compartilhada dos produtos ChronoKairo.
 *
 * Todos os produtos falam com o mesmo Supabase da organizacao. A config mora
 * em UM lugar: o `.env` na raiz do monorepo. Cada app carrega esse arquivo e
 * expoe a config no formato que a sua toolchain espera:
 *
 *   - Next.js  -> NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
 *   - Vite     -> import.meta.env.SUPABASE_URL (envPrefix)
 *   - shell iOS-> CK_SUPABASE_URL / CK_SUPABASE_ANON_KEY (Info.plist)
 *
 * As chaves `anon` e `url` sao publicas por design: quem protege e o RLS do
 * Postgres, nunca a chave. Nenhum segredo (service role, Resend, LiveKit)
 * entra aqui — esses ficam no `.env` do produto que os usa.
 *
 * O arquivo `.env` da raiz e o unico lugar com o valor de verdade. Os
 * `.env.example` dos apps apontam para ele.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

/** Raiz do monorepo (products/sst/web/ fica dois niveis abaixo da raiz). */
export const monorepoRoot = resolve(here, '..');

/**
 * Le um arquivo .env simples (KEY=VALUE, com aspas opcionais e comentarios).
 * Nao e um parser de .env completo de proposito: o arquivo compartilhado tem
 * poucos pares e nao precisa de dependencia extra.
 */
export function parseEnv(text: string): Record<string, string> {
  const values: Record<string, string> = {};
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const separador = line.indexOf('=');
    if (separador < 1) continue;
    const chave = line.slice(0, separador).trim();
    let valor = line.slice(separador + 1).trim();
    if (
      (valor.startsWith('"') && valor.endsWith('"')) ||
      (valor.startsWith("'") && valor.endsWith("'"))
    ) {
      valor = valor.slice(1, -1);
    }
    values[chave] = valor;
  }
  return values;
}

/** Le o `.env` compartilhado da raiz (e o `.env.local`, se existir). */
export function readSharedEnv(root = monorepoRoot): Record<string, string> {
  const arquivos = ['.env', '.env.local'];
  const valores: Record<string, string> = {};
  for (const arquivo of arquivos) {
    const caminho = join(root, arquivo);
    if (!existsSync(caminho)) continue;
    Object.assign(valores, parseEnv(readFileSync(caminho, 'utf8')));
  }
  return valores;
}

/**
 * Carrega a config compartilhada no `process.env`, nos nomes que cada
 * toolchain usa. Idempotente e sem sobrescrever o que ja vier do ambiente
 * (CI, shell nativo, docker) — o `.env` da raiz e o padrao, nao a imposicao.
 */
export function loadSharedEnv(opcoes: { root?: string; force?: boolean } = {}) {
  const root = opcoes.root ?? monorepoRoot;
  const forcar = opcoes.force ?? false;
  const valores = readSharedEnv(root);

  const url = valores.NEXT_PUBLIC_SUPABASE_URL ?? valores.SUPABASE_URL ?? valores.VITE_SUPABASE_URL;
  const anonKey =
    valores.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    ?? valores.NEXT_PUBLIC_SUPABASE_ANON_KEY
    ?? valores.SUPABASE_ANON_KEY
    ?? valores.VITE_SUPABASE_ANON_KEY;

  const definir = (nome: string, valor?: string) => {
    if (!valor) return;
    if (forcar || !process.env[nome]) process.env[nome] = valor;
  };

  definir('NEXT_PUBLIC_SUPABASE_URL', url);
  definir('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', anonKey);
  definir('SUPABASE_URL', url);
  definir('SUPABASE_ANON_KEY', anonKey);
  definir('NEXT_PUBLIC_SUPABASE_ANON_KEY', anonKey);
  definir('VITE_SUPABASE_URL', url);
  definir('VITE_SUPABASE_ANON_KEY', anonKey);
  definir('CK_SUPABASE_URL', url);
  definir('CK_SUPABASE_KEY', anonKey);

  return { url, anonKey };
}

export default loadSharedEnv;
