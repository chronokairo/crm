// @ts-nocheck
// ─── LEGACY — movido de chronokairo/thinktrack (Módulo Forge) ───
// DÉBITO TÉCNICO: camada de dados ainda aponta para DocumentStore (db não existe em crm);
// adaptar para supabase/browser-storage e rotear. Ver ADR-0007.
// Propostas service using DocumentStore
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
    Timestamp,
} from '@chronokairo/database/documents';
import { db } from '@chronokairo/database/backend';

export type PropostaStatus = 'rascunho' | 'enviada' | 'em_negociacao' | 'aceita' | 'recusada';
export type PropostaVersion = { version: string; sentAt: string | null; value: number };

export interface Proposta {
    id: string;
    title: string;
    client: string;
    status: PropostaStatus;
    scope: string;
    stack: string[];
    estimatedHours: number;
    value: number;
    currentVersion: string;
    versions: PropostaVersion[];
    createdAt: string;
    updatedAt: string;
    signedAt: string | null;
}

export type NewPropostaInput = Omit<Proposta, 'id' | 'createdAt' | 'updatedAt' | 'currentVersion' | 'versions'>;

const COLLECTION = 'propostas';

function toISODate(ts: Timestamp | string | null): string | null {
    if (!ts) return null;
    if (typeof ts === 'string') return ts;
    return ts.toDate().toISOString().split('T')[0];
}

function docToProsposta(id: string, data: Record<string, unknown>): Proposta {
    return {
        id,
        title: data.title as string,
        client: data.client as string,
        status: data.status as PropostaStatus,
        scope: data.scope as string,
        stack: (data.stack as string[]) ?? [],
        estimatedHours: data.estimatedHours as number,
        value: data.value as number,
        currentVersion: data.currentVersion as string,
        versions: (data.versions as PropostaVersion[]) ?? [],
        createdAt: toISODate(data.createdAt as Timestamp | string) ?? new Date().toISOString().split('T')[0],
        updatedAt: toISODate(data.updatedAt as Timestamp | string) ?? new Date().toISOString().split('T')[0],
        signedAt: toISODate(data.signedAt as Timestamp | string | null),
    };
}

export const propostasService = {
    async list(): Promise<Proposta[]> {
        if (!db) return [];
        const q = query(collection(db, COLLECTION), orderBy('createdAt', 'desc'));
        const snap = await getDocs(q);
        return snap.docs.map(d => docToProsposta(d.id, d.data() as Record<string, unknown>));
    },

    async create(input: NewPropostaInput): Promise<Proposta> {
        if (!db) throw new Error('Supabase não disponível');
        const today = new Date().toISOString().split('T')[0];
        const payload = {
            ...input,
            currentVersion: 'v1',
            versions: [{ version: 'v1', sentAt: null, value: input.value }],
            createdAt: today,
            updatedAt: today,
            signedAt: null,
        };
        const ref = await addDoc(collection(db, COLLECTION), {
            ...payload,
            _createdAt: serverTimestamp(),
        });
        return { id: ref.id, ...payload };
    },

    async update(id: string, changes: Partial<Omit<Proposta, 'id'>>): Promise<void> {
        if (!db) throw new Error('Supabase não disponível');
        const today = new Date().toISOString().split('T')[0];
        await updateDoc(doc(db, COLLECTION, id), { ...changes, updatedAt: today });
    },

    async delete(id: string): Promise<void> {
        if (!db) throw new Error('Supabase não disponível');
        await deleteDoc(doc(db, COLLECTION, id));
    },
};
