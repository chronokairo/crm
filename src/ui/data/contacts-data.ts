export interface ContatoItem {
  id: string;
  nome: string;
  cargo: string;
  empresa: string;
  tipo: string;
  email: string;
  telefone: string;
  celular?: string;
  cidade: string;
  endereco?: string;
  interacao: string;
  segmento: string;
  status: string;
}

// Sem dados embutidos: contatos reais vêm do Supabase após login (crm#13, LGPD).
export const DEFAULT_REAL_CONTACTS: ContatoItem[] = [];
