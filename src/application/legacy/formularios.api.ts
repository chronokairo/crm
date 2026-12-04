// @ts-nocheck
// ─── LEGACY — movido de chronokairo/thinktrack (Módulo Nexus) ───
// DÉBITO TÉCNICO: modelo/API divergem do formularios.api nativo do crm (marketing);
// avaliar unificação e migrar camada de dados. Ver ADR-0007.
// formularios.api.ts — DocumentStore CRUD for the `formularios` collection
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
import { db as _db } from '@chronokairo/database/backend';
import type { DocumentStore } from '@chronokairo/database/documents';

const db = _db as DocumentStore;

export type FormularioTipo = 'Briefing' | 'Proposta' | 'NPS';
export type FormularioStatus = 'ativo' | 'inativo';

export interface Formulario {
    id: string;
    nome: string;
    descricao: string;
    campos: number;
    respostas: number;
    tipo: FormularioTipo;
    status: FormularioStatus;
    dataCriacao: string; // ISO date YYYY-MM-DD
}

type FormularioInput = Omit<Formulario, 'id'>;

const COLLECTION = 'formularios';

function toFormulario(id: string, data: Record<string, unknown>): Formulario {
    return {
        id,
        nome: (data.nome as string) ?? '',
        descricao: (data.descricao as string) ?? '',
        campos: (data.campos as number) ?? 0,
        respostas: (data.respostas as number) ?? 0,
        tipo: (data.tipo as FormularioTipo) ?? 'Briefing',
        status: (data.status as FormularioStatus) ?? 'ativo',
        dataCriacao: (data.dataCriacao as string) ?? '',
    };
}

export const formulariosApi = {
    async list(): Promise<Formulario[]> {
        const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        return snap.docs.map(d => toFormulario(d.id, d.data() as Record<string, unknown>));
    },

    async create(input: FormularioInput): Promise<Formulario> {
        const ref = await addDoc(collection(db, COLLECTION), {
            ...input,
            createdAt: serverTimestamp(),
        });
        return { id: ref.id, ...input };
    },

    async update(id: string, changes: Partial<FormularioInput>): Promise<void> {
        await updateDoc(doc(db, COLLECTION, id), {
            ...changes,
            updatedAt: serverTimestamp(),
        });
    },

    async remove(id: string): Promise<void> {
        await deleteDoc(doc(db, COLLECTION, id));
    },
};
