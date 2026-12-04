// Entrada browser-safe: a raiz do @chronokairo/database inclui
// `createServerClient` (next/headers), que nao existe no Pages Router.
import { createBrowserClient } from '@chronokairo/database/browser';

// Acesso ESTÁTICO a process.env.NEXT_PUBLIC_*: o Next so injeta no bundle
// expressoes estaticas de membro. O leitor dinamico de env da lib funciona em
// `next dev`, mas vira undefined no export estatico (process.env do browser
// nao carrega os valores em producao). Passar explicitamente garante o inline
// no build e evita qualquer fallback hardcoded na saida.
export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);
export default supabase;