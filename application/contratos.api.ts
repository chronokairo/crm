// @ts-nocheck
// ─── LEGACY — movido de chronokairo/thinktrack (Módulo Forge) ───
// DÉBITO TÉCNICO: camada de dados ainda aponta para DocumentStore (db não existe em crm);
// adaptar para supabase/browser-storage e rotear. Ver ADR-0007.
// contratos.api.ts — DocumentStore CRUD for contracts
import {
    collection,
    doc,
    addDoc,
    getDocs,
    updateDoc,
    deleteDoc,
    query,
    orderBy,
    serverTimestamp,
} from '@chronokairo/database/documents';
import { db } from '@chronokairo/database/backend';

export type ContractType = 'projeto_fixo' | 'retainer_mensal' | 'suporte';
export type ContractStatus = 'ativo' | 'vencendo' | 'renovando' | 'encerrado';

export interface Contrato {
    id: string;
    cliente: string;
    tipo: ContractType;
    valor: number;
    dataInicio: string;        // ISO date string YYYY-MM-DD
    dataVencimento: string;    // ISO date string YYYY-MM-DD
    renovacaoAutomatica: boolean;
    status: ContractStatus;
    responsavel: string;
    descricao: string;
}

type ContratoInput = Omit<Contrato, 'id'>;

const COLLECTION = 'contratos';

function toContrato(id: string, data: Record<string, unknown>): Contrato {
    return {
        id,
        cliente: (data.cliente as string) ?? '',
        tipo: (data.tipo as ContractType) ?? 'projeto_fixo',
        valor: (data.valor as number) ?? 0,
        dataInicio: (data.dataInicio as string) ?? '',
        dataVencimento: (data.dataVencimento as string) ?? '',
        renovacaoAutomatica: Boolean(data.renovacaoAutomatica),
        status: (data.status as ContractStatus) ?? 'ativo',
        responsavel: (data.responsavel as string) ?? '',
        descricao: (data.descricao as string) ?? '',
    };
}

export const contratosApi = {
    async list(): Promise<Contrato[]> {
        if (!db) throw new Error('db not ready');
        const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        return snap.docs.map(d => toContrato(d.id, d.data() as Record<string, unknown>));
    },

    async create(input: ContratoInput): Promise<Contrato> {
        if (!db) throw new Error('db not ready');
        const ref = await addDoc(collection(db, COLLECTION), {
            ...input,
            createdAt: serverTimestamp(),
        });
        return { id: ref.id, ...input };
    },

    async update(id: string, changes: Partial<ContratoInput>): Promise<void> {
        if (!db) throw new Error('db not ready');
        await updateDoc(doc(db, COLLECTION, id), {
            ...changes,
            updatedAt: serverTimestamp(),
        });
    },

    async remove(id: string): Promise<void> {
        if (!db) throw new Error('db not ready');
        await deleteDoc(doc(db, COLLECTION, id));
    },
};
