import { readBrowserJson, writeBrowserJson, readBrowserString, writeBrowserString } from '@chronokairo/ui';

export interface Deal {
    id: string;
    name: string;
    amount: number;
    status: string;
    createdAt: string;
}

const STORAGE_KEY = 'thinktrack:organizations:deals';
const readDeals = (): Deal[] => readBrowserJson<Deal[]>(STORAGE_KEY, []);

export const dealsApi = {
    async list(): Promise<Deal[]> { return readDeals(); },
};
