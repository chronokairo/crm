import { readBrowserJson, writeBrowserJson, readBrowserString, writeBrowserString } from '@chronokairo/ui';

export interface TrafficLead {
    id: string;
    name: string;
    email: string;
    phone: string;
    interest: string;
    unit: string;
    origin: string;
    status: string;
    date: string;
    source?: string;
    createdAt: string;
}

const STORAGE_KEY = 'thinktrack:organizations:traffic-leads';
const readLeads = (): TrafficLead[] => readBrowserJson<TrafficLead[]>(STORAGE_KEY, []);
const writeLeads = (leads: TrafficLead[]) => { writeBrowserJson(STORAGE_KEY, leads); };

export const trafficLeadsApi = {
    async list(): Promise<TrafficLead[]> { return readLeads(); },
    async create(lead: Omit<TrafficLead, 'id' | 'createdAt'>): Promise<TrafficLead> {
        const next = { ...lead, id: `lead_${Date.now()}`, createdAt: new Date().toISOString() };
        writeLeads([next, ...readLeads()]);
        return next;
    },
};
