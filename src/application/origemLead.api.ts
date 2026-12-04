import { readBrowserJson, writeBrowserJson, readBrowserString, writeBrowserString } from '@chronokairo/ui';

export type CanalOrigem = 'indicação' | 'site' | 'rede_social' | 'evento' | 'outro';

const STORAGE_KEY = 'thinktrack:organizations:origem-lead';

export const origemLeadApi = {
    async getAll(): Promise<CanalOrigem[]> {
        return ['indicação', 'site', 'rede_social', 'evento', 'outro'];
    },
    async getSelected(): Promise<CanalOrigem | null> {
        return readBrowserString(STORAGE_KEY) as CanalOrigem | null;
    },
    async setSelected(canal: CanalOrigem): Promise<boolean> {
        return writeBrowserString(STORAGE_KEY, canal);
    },
};
