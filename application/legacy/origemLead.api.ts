// @ts-nocheck
// ─── LEGACY — movido de chronokairo/thinktrack (Módulo Nexus) ───
// DÉBITO TÉCNICO: modelo/API divergem do origemLead.api nativo do crm (marketing);
// avaliar unificação e migrar camada de dados. Ver ADR-0007.
// origemLead.api.ts — DocumentStore CRUD for the `origemLead` collection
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

export interface CanalOrigem {
    id: string;
    canal: string;
    leads: number;
    conversoes: number;
    cpl: number;    // Custo por Lead em R$; 0 = orgânico
    cor: string;
}

type CanalOrigemInput = Omit<CanalOrigem, 'id'>;

const COLLECTION = 'origemLead';

function toCanalOrigem(id: string, data: Record<string, unknown>): CanalOrigem {
    return {
        id,
        canal: (data.canal as string) ?? '',
        leads: (data.leads as number) ?? 0,
        conversoes: (data.conversoes as number) ?? 0,
        cpl: (data.cpl as number) ?? 0,
        cor: (data.cor as string) ?? '#71717A',
    };
}

export const origemLeadApi = {
    async list(): Promise<CanalOrigem[]> {
        const q = query(collection(db, COLLECTION), orderBy('leads', 'desc'));
        const snap = await getDocs(q);
        return snap.docs.map(d => toCanalOrigem(d.id, d.data() as Record<string, unknown>));
    },

    async create(input: CanalOrigemInput): Promise<CanalOrigem> {
        const ref = await addDoc(collection(db, COLLECTION), {
            ...input,
            createdAt: serverTimestamp(),
        });
        return { id: ref.id, ...input };
    },

    async update(id: string, changes: Partial<CanalOrigemInput>): Promise<void> {
        await updateDoc(doc(db, COLLECTION, id), {
            ...changes,
            updatedAt: serverTimestamp(),
        });
    },

    async remove(id: string): Promise<void> {
        await deleteDoc(doc(db, COLLECTION, id));
    },
};
