import { supabase } from '@/shared/database';
import {
  customersRepository,
  type CustomerEntity,
  type CustomerEndereco,
  type CustomerResponsavel,
} from '@/domains/crm/infra/supabase/customers.repository';

export type ClienteTipo = 'PF' | 'PJ';
export type PreferenciaContato = 'WhatsApp' | 'Email' | 'Telefone' | 'Outro';

export interface ClienteEndereco {
    rua?: string;
    numero?: string;
    bairro?: string;
    cidade?: string;
    estado?: string;
    cep?: string;
}

export interface ClienteStakeholder {
    nome: string;
    cargo?: string;
    cpf?: string;
    telefone?: string;
    email?: string;
}

export type ClienteResponsavel = ClienteStakeholder;

export interface Cliente {
    id: string;
    tipo: ClienteTipo;
    nomeCompleto: string;
    nomeFantasia?: string;
    cpf?: string;
    cnpj?: string;
    dataNascimento?: string;
    inscricaoEstadual?: string;
    areaAtuacao?: string;
    email?: string;
    phone?: string;
    origemCadastro?: string;
    preferenciaContato?: PreferenciaContato;
    interesseProdutos?: string;
    observacoes?: string;
    status?: string;
    since?: string;
    segmento?: string;
    nps?: number | null;
    faturamento?: number;
    projetos?: string[];
    stakeholders?: ClienteStakeholder[];
    endereco: ClienteEndereco;
    responsavelId?: string | null;
    responsavel?: ClienteResponsavel | null;
    empresaIds: string[];
}

export interface NewClienteInput {
    tipo: ClienteTipo;
    nomeCompleto: string;
    nomeFantasia?: string;
    cpf?: string;
    cnpj?: string;
    dataNascimento?: string;
    inscricaoEstadual?: string;
    areaAtuacao?: string;
    email?: string;
    phone?: string;
    endereco?: ClienteEndereco;
    preferenciaContato?: PreferenciaContato;
    origemCadastro?: string;
    interesseProdutos?: string;
    observacoes?: string;
    status?: string;
    since?: string;
    segmento?: string;
    projetos?: string[];
    faturamento?: number;
    nps?: number | null;
    responsavel?: ClienteStakeholder | null;
    responsavelId?: string;
    empresaIds?: string[];
    stakeholders?: ClienteStakeholder[];
}

function entityToCliente(e: CustomerEntity): Cliente {
    const tipo = (e.tipo === 'PJ' ? 'PJ' : 'PF') as ClienteTipo;
    const endereco: ClienteEndereco = (e.endereco as any) ?? {};
    const responsavel = (e.responsavel as ClienteStakeholder) ?? null;
    return {
        id: e.id,
        tipo,
        nomeCompleto: e.name,
        nomeFantasia: e.nome_fantasia ?? undefined,
        cpf: tipo === 'PF' ? (e.documento ?? undefined) : undefined,
        cnpj: tipo === 'PJ' ? (e.documento ?? undefined) : undefined,
        email: e.email ?? undefined,
        phone: e.phone ?? undefined,
        origemCadastro: e.origem_cadastro ?? undefined,
        observacoes: e.observacoes ?? undefined,
        status: e.status,
        since: e.created_at,
        segmento: e.segmento ?? undefined,
        nps: e.nps ?? null,
        faturamento: Number(e.valor_mensal) || 0,
        projetos: [],
        stakeholders: [],
        endereco,
        responsavel,
        responsavelId: null,
        empresaIds: (e.empresa_ids as string[]) ?? [],
    };
}

function inputToEntityRow(
    input: NewClienteInput,
    organizationId: string,
): Omit<CustomerEntity, 'id' | 'created_at' | 'updated_at'> {
    if (input.tipo !== 'PJ') throw new Error('Clientes devem ser empresas. Cadastre pessoas físicas como contatos ou sócios.');
    const doc = input.tipo === 'PJ' ? (input.cnpj ?? '') : (input.cpf ?? '');
    return {
        organization_id: organizationId,
        name: input.nomeCompleto,
        tipo: input.tipo,
        nome_fantasia: input.nomeFantasia,
        documento: doc || undefined,
        email: input.email,
        phone: input.phone,
        status: input.status ?? 'New',
        estimated_value: input.faturamento ?? 0,
        contrato_ativo: false,
        valor_mensal: input.faturamento ?? 0,
        cidade: input.endereco?.cidade,
        segmento: input.segmento,
        endereco: input.endereco as unknown as Record<string, unknown>,
        responsavel: (input.responsavel as unknown as Record<string, unknown>) ?? null,
        origem_cadastro: input.origemCadastro,
        observacoes: input.observacoes,
        nps: input.nps ?? null,
        empresa_ids: input.empresaIds ?? [],
    };
}

export const getClientes = async (): Promise<Cliente[]> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data: memberships } = await supabase
        .from('organization_members')
        .select('organization_id')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .limit(1);

    if (!memberships?.length) return [];

    const orgId = memberships[0].organization_id;
    const entities = await customersRepository.getByOrganizationId(orgId);
    return entities.map(entityToCliente);
};

export const deleteCliente = async (clienteId: string): Promise<boolean> => {
    await customersRepository.delete(clienteId);
    return true;
};

export const addCliente = async (input: NewClienteInput): Promise<Cliente> => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Usuário não autenticado');

    const { data: memberships } = await supabase
        .from('organization_members')
        .select('organization_id')
        .eq('user_id', user.id)
        .eq('status', 'active')
        .limit(1);

    if (!memberships?.length) throw new Error('Nenhuma organização ativa');

    const orgId = memberships[0].organization_id;
    const row = inputToEntityRow(input, orgId);
    const created = await customersRepository.create(row);
    return entityToCliente(created);
};

export const updateCliente = async (clienteId: string, updates: Partial<NewClienteInput>): Promise<Cliente | null> => {
    if (!updates) return null;
    if (updates.tipo === 'PF' || updates.cpf) throw new Error('Clientes devem ser empresas. Cadastre pessoas físicas como contatos ou sócios.');

    const patch: Partial<CustomerEntity> = {};
    if (updates.tipo) patch.tipo = updates.tipo;
    if (updates.nomeCompleto !== undefined) patch.name = updates.nomeCompleto;
    if (updates.nomeFantasia !== undefined) patch.nome_fantasia = updates.nomeFantasia;
    if (updates.email !== undefined) patch.email = updates.email;
    if (updates.phone !== undefined) patch.phone = updates.phone;
    if (updates.status !== undefined) patch.status = updates.status;
    if (updates.segmento !== undefined) patch.segmento = updates.segmento;
    if (updates.observacoes !== undefined) patch.observacoes = updates.observacoes;
    if (updates.origemCadastro !== undefined) patch.origem_cadastro = updates.origemCadastro;
    if (updates.nps !== undefined) patch.nps = updates.nps;
    if (updates.faturamento !== undefined) {
        patch.valor_mensal = updates.faturamento;
        patch.estimated_value = updates.faturamento;
    }
    if (updates.endereco !== undefined) patch.endereco = updates.endereco as any;
    if (updates.responsavel !== undefined) patch.responsavel = updates.responsavel as any;
    if (updates.empresaIds !== undefined) patch.empresa_ids = updates.empresaIds;

    if (updates.tipo || updates.cpf || updates.cnpj) {
        const tipo = updates.tipo ?? 'PF';
        patch.documento = tipo === 'PJ' ? (updates.cnpj ?? '') : (updates.cpf ?? '');
    }

    const updated = await customersRepository.update(clienteId, patch);
    return entityToCliente(updated);
};

export const addClienteWithPortalAccess = async (input: NewClienteInput, _senha?: string): Promise<Cliente> => addCliente(input);

export const addClientePJWithResponsavel = async (input: NewClienteInput, responsavel?: Partial<ClienteResponsavel>) => {
    return addCliente({ ...input, responsavel: responsavel as ClienteStakeholder | undefined });
};

export const linkPFtoPJ = async (pfId: string, pjId: string): Promise<boolean> => {
    const pf = await customersRepository.getById(pfId);
    if (!pf) return false;
    const currentIds = (pf.empresa_ids as string[]) ?? [];
    if (!currentIds.includes(pjId)) {
        await customersRepository.update(pfId, { empresa_ids: [...currentIds, pjId] });
    }
    return true;
};
