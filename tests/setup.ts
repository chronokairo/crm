/**
 * Preparação comum dos testes do CRM no Vitest (ambiente jsdom do root).
 *
 * Antes da consolidação estes testes rodavam com `node --test` e criavam o
 * JSDOM manualmente. No chat o Vitest já fornece `window`/`document`; aqui só
 * ficam as garantias determinísticas: env públicas fictícias, `<dialog>` e
 * nenhuma chamada de rede real.
 */
process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://unit-test.supabase.co';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'unit-test-anon-key';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
if (typeof HTMLDialogElement !== 'undefined') {
  HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
  HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; };
}
globalThis.fetch = async () => { throw new Error('Network access is disabled in unit tests'); };

/** Mantido por compatibilidade com os testes migrados de `node --test`. */
export const closeDom = () => {};
