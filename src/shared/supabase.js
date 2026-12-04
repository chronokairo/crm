const { createClient } = require('@supabase/supabase-js');

/**
 * Cliente Supabase para o Chronokairo CRM.
 *
 * Variáveis de ambiente necessárias:
 *   SUPABASE_URL      - URL do projeto Supabase
 *   SUPABASE_ANON_KEY - Chave pública anônima (para cliente/browser)
 *   SUPABASE_SERVICE_ROLE_KEY - Chave de serviço (apenas servidor/admin)
 *
 * Copie .env.example para .env e preencha com suas credenciais.
 */

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.warn(
    '[supabase] SUPABASE_URL e/ou SUPABASE_ANON_KEY não definidos. ' +
      'Defina-as no arquivo .env antes de iniciar o servidor.'
  );
}

/**
 * Cliente Supabase com chave anônima (usa autenticação do usuário).
 * Útil para operações frontend ou quando o usuário está autenticado.
 */
const supabase = createClient(supabaseUrl, supabaseAnonKey);

/**
 * Cliente Supabase com chave de service role (bypassa RLS).
 * Útil para operações administrativas no servidor.
 */
const supabaseAdmin = supabaseServiceRoleKey
  ? createClient(supabaseUrl, supabaseServiceRoleKey)
  : null;

module.exports = { supabase, supabaseAdmin };
