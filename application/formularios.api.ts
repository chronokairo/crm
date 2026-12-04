import { readBrowserJson, writeBrowserJson, readBrowserString, writeBrowserString } from '@chronokairo/ui';

export type FormularioTipo = 'contato' | 'orcamento' | 'suporte' | 'outro';
export type FormularioStatus = 'novo' | 'lendo' | 'respondido' | 'arquivado';

export interface Formulario {
    id: string;
    title: string;
    tipo: FormularioTipo;
    status: FormularioStatus;
    createdAt: string;
}

const STORAGE_KEY = 'thinktrack:organizations:formularios';
const readForms = (): Formulario[] => readBrowserJson<Formulario[]>(STORAGE_KEY, []);

export const formulariosApi = {
    async list(): Promise<Formulario[]> { return readForms(); },
};
