import { readBrowserJson, writeBrowserJson, readBrowserString, writeBrowserString } from '@chronokairo/ui';

export type MeetingType = 'discovery' | 'demo' | 'proposta' | 'outro';
export type MeetingPlatform = 'google_meet' | 'teams' | 'zoom' | 'presencial';

export interface Meeting {
    id: string;
    title: string;
    type: MeetingType;
    platform: MeetingPlatform;
    date: string;
    time: string;
    duration: number;
    client: string;
    attendees: string[];
    link: string;
    notes: string;
}

const STORAGE_KEY = 'thinktrack:organizations:agenda';
const readMeetings = (): Meeting[] => readBrowserJson<Meeting[]>(STORAGE_KEY, []);
const writeMeetings = (meetings: Meeting[]) => { writeBrowserJson(STORAGE_KEY, meetings); };

const uid = () => `meeting_${Date.now()}_${Math.random().toString(16).slice(2)}`;

export const agendaApi = {
    async list(): Promise<Meeting[]> {
        return readMeetings();
    },
    async create(meeting: Omit<Meeting, 'id'>): Promise<Meeting> {
        const next = { ...meeting, id: uid() };
        writeMeetings([next, ...readMeetings()]);
        return next;
    },
    async update(id: string, updates: Partial<Meeting>): Promise<Meeting | null> {
        const meetings = readMeetings();
        const next = meetings.map((meeting) => meeting.id === id ? { ...meeting, ...updates } : meeting);
        writeMeetings(next);
        return next.find((meeting) => meeting.id === id) ?? null;
    },
    async remove(id: string): Promise<boolean> {
        writeMeetings(readMeetings().filter((meeting) => meeting.id !== id));
        return true;
    },
};
