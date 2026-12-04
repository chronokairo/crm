// Entrada browser-safe: a raiz do @chronokairo/database inclui
// `createServerClient` (next/headers), que nao existe no Pages Router.
import { createBrowserClient } from '@chronokairo/database/browser';

export const supabase = createBrowserClient();
export default supabase;