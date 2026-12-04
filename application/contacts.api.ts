import { readBrowserJson, writeBrowserJson, readBrowserString, writeBrowserString } from '@chronokairo/ui';
import type { ContatoItem } from '../ui/data/contacts-data';

const STORAGE_KEY = 'thinktrack:organizations:crm_contacts';

export type ContactsChangeHandler = (contacts: ContatoItem[]) => void;

export interface ContactsApi {
  list(): Promise<ContatoItem[]>;
  save(contacts: ContatoItem[]): void;
  subscribe(onChange: ContactsChangeHandler): () => void;
}

export const contactsApi: ContactsApi = {
  async list() {
    return readBrowserJson<ContatoItem[]>(STORAGE_KEY, []);
  },

  save(contacts) {
    writeBrowserJson(STORAGE_KEY, contacts);
  },

  subscribe(onChange) {
    const handler = () => {
      void contactsApi.list().then(onChange).catch(() => undefined);
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  },
};