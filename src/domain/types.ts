export interface ClienteItem {
  id: string;
  name?: string;
  nome?: string;
  trade_name?: string;
  tradeName?: string;
  empresa?: string;
  tax_id?: string;
  documento?: string;
  cnpj?: string;
  email: string;
  phone?: string;
  telefone?: string;
  segmento?: string;
  grupo?: string;
  cidade: string;
  status: 'active' | 'inactive' | 'prospect' | 'inadimplente' | 'in-progress';
  statusJuridico?: string;
  motivoBloqueio?: string;
  contratoAtivo?: string;
  valorMensal?: string;
  created_at?: string;
  mrr?: number;
  setup_fee?: number;
  observacoes?: string;
}

export interface ContatoItem {
  id: string;
  nome: string;
  cargo: string;
  empresa: string;
  empresaId: string;
  email: string;
  telefone: string;
  tipo: 'Cliente' | 'Lead B2B' | 'Parceiro' | 'Fornecedor';
  cidade: string;
  origem: string;
  status: 'Ativo' | 'Em Negociação' | 'Inadimplente / Jurídico';
  avatar?: string;
  observacao?: string;
}

export interface LeadItem {
  id: string;
  empresa: string;
  contato: string;
  email: string;
  telefone: string;
  status: 'Novo' | 'Qualificado' | 'Em Proposta' | 'Fechado' | 'Perdido';
  valor: number;
  origem: string;
  data: string;
}

export interface PropostaItem {
  id: string;
  titulo: string;
  cliente: string;
  valor: number;
  status: 'Rascunho' | 'Enviada' | 'Aceita' | 'Recusada' | 'Expirada';
  validade: string;
}
