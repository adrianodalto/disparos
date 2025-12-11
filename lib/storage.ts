
import { CampaignStats, Contact } from './types';

// In-memory storage for the active session
// NOTE: For production, use a Database (Postgres/Redis/SQLite)
let globalContacts: Contact[] = [];

export const storage = {
    setContacts: (contacts: Contact[]) => {
        globalContacts = contacts;
    },

    getContacts: () => {
        return globalContacts;
    },

    updateContactStatus: (phone: string, status: Contact['status'], messageId?: string, failReason?: string) => {
        const contact = globalContacts.find(c => c.phone_e164 === phone || c.messageId === messageId);
        if (contact) {
            if (status) contact.status = status;
            if (messageId) contact.messageId = messageId;
            if (failReason) contact.failReason = failReason;
            contact.lastUpdated = Date.now();
        }
    },

    getStats: (): CampaignStats => {
        return {
            total: globalContacts.length,
            pending: globalContacts.filter(c => c.status === 'PENDING').length,
            sent: globalContacts.filter(c => c.status === 'SENT').length,
            delivered: globalContacts.filter(c => c.status === 'DELIVERED').length,
            read: globalContacts.filter(c => c.status === 'READ').length,
            failed: globalContacts.filter(c => c.status === 'FAILED').length,
            opt_out: globalContacts.filter(c => c.status === 'OPT_OUT').length,
        };
    }
};
