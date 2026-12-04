import type { Database } from '@chronokairo/database';
import { supabase } from '@/shared/supabase';

type CustomerJsonField = Database['public']['Tables']['customers']['Insert']['endereco'];

export interface CustomerEndereco {
  rua?: string;
  numero?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  cep?: string;
}

export interface CustomerResponsavel {
  nome?: string;
  cargo?: string;
  cpf?: string;
  telefone?: string;
  email?: string;
}

export interface CustomerEntity {
  id: string;
  organization_id: string;
  name: string;
  company?: string;
  email?: string;
  phone?: string;
  status: string;
  estimated_value: number;
  created_at: string;
  updated_at: string;
  created_by?: string;
  updated_by?: string;
  // CRM extension columns
  tipo: 'PF' | 'PJ';
  nome_fantasia?: string;
  documento?: string;
  cidade?: string;
  segmento?: string;
  contrato_ativo: boolean;
  valor_mensal: number;
  status_juridico?: string;
  motivo_bloqueio?: string;
  endereco?: CustomerEndereco;
  responsavel?: CustomerResponsavel;
  origem_cadastro?: string;
  observacoes?: string;
  nps?: number | null;
  empresa_ids: string[];
}

export class CustomersRepository {
  async getByOrganizationId(organizationId: string): Promise<CustomerEntity[]> {
    const rows:CustomerEntity[]=[];
    for(let offset=0;;offset+=500){
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('organization_id', organizationId)
      .eq('record_type', 'company').eq('tipo', 'PJ')
      .order('created_at', { ascending: false }).order('id').range(offset,offset+499);

    if (error) {
      console.warn('Supabase RLS/dados:', error.message);
      throw error;
    }

    rows.push(...((data || []) as CustomerEntity[]));
    if(!data||data.length<500)return rows;
    }
  }

  async getById(id: string): Promise<CustomerEntity | null> {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('id', id)
      .single();

    if (error) return null;
    return data as CustomerEntity;
  }

  async create(customerData: Omit<CustomerEntity, 'id' | 'created_at' | 'updated_at'>): Promise<CustomerEntity> {
    const toInsert = {
      ...customerData,
      endereco: (customerData.endereco as unknown as CustomerJsonField) ?? null,
      responsavel: (customerData.responsavel as unknown as CustomerJsonField) ?? null,
    };
    const { data, error } = await supabase
      .from('customers')
      .insert([toInsert])
      .select()
      .single();

    if (error) {
      console.error('Erro ao criar cliente:', error);
      throw error;
    }

    return data as CustomerEntity;
  }

  async update(id: string, updates: Partial<CustomerEntity>): Promise<CustomerEntity> {
    const toUpdate = {
      ...updates,
      endereco: (updates.endereco as unknown as CustomerJsonField) ?? null,
      responsavel: (updates.responsavel as unknown as CustomerJsonField) ?? null,
    };
    const { data, error } = await supabase
      .from('customers')
      .update(toUpdate)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error('Erro ao atualizar cliente:', error);
      throw error;
    }

    return data as CustomerEntity;
  }

  async delete(id: string): Promise<void> {
    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Erro ao remover cliente:', error);
      throw error;
    }
  }
}

export const customersRepository = new CustomersRepository();

