
import pLimit from 'p-limit';
import { config } from './config';
import { storage } from './storage';
import { Contact } from './types';

// Rate limit: 80 concurrent requests effectively acts as a throughput cap if API is fast.
// For stricter MPS, we would need a token bucket.
const limit = pLimit(80);

const BASE_URL = `https://graph.facebook.com/${config.version}`;

interface SendResult {
    success: boolean;
    messageId?: string;
    error?: string;
}

export const whatsapp = {
    // Generic Send Function
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    sendPayload: async (to: string, payload: any): Promise<SendResult> => {
        const url = `${BASE_URL}/${config.phoneNumberId}/messages`;

        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${config.accessToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    messaging_product: 'whatsapp',
                    recipient_type: 'individual',
                    to: to,
                    ...payload
                })
            });

            const data = await response.json();

            if (!response.ok) {
                console.error('WhatsApp API Error:', data);
                return { success: false, error: data.error?.message || 'Unknown error' };
            }

            return { success: true, messageId: data.messages?.[0]?.id };
        } catch (e: any) { // eslint-disable-line @typescript-eslint/no-explicit-any
            console.error('Request Logic Error:', e);
            return { success: false, error: e.message };
        }
    },

    // Send Template Message (Outside 24h window)
    sendTemplate: async (contact: Contact) => {
        // Construct components based on variables
        // Simple logic: body variables {{1}}, {{2}} mapped to variavel1, variavel2
        const parameters = [];
        if (contact.variavel1) parameters.push({ type: 'text', text: contact.variavel1 });
        if (contact.variavel2) parameters.push({ type: 'text', text: contact.variavel2 });

        // Handle CTA link modification if parameter is allowed in template (usually URL button has {{1}})
        // If template has specific button w/ variable, logic needs to be specific.
        // For this generic agent, we assume body params only unless specified.

        const payload = {
            type: 'template',
            template: {
                name: contact.caminho_template,
                language: { code: 'pt_BR' }, // Default
                components: [
                    {
                        type: 'body',
                        parameters: parameters
                    }
                    // If CTA button needs param:
                    // { type: 'button', sub_type: 'url', index: 0, parameters: [{ type: 'text', text: 'suffix' }] }
                ]
            }
        };

        return whatsapp.sendPayload(contact.phone_e164, payload);
    },

    // Send Session Message (Inside 24h window) - e.g., Interactive List/Buttons
    sendSessionMessage: async (contact: Contact) => {
        // Example: Interactive Button
        const payload = {
            type: 'interactive',
            interactive: {
                type: 'button',
                body: { text: `Oi ${contact.nome}, vimos seu interesse. Como podemos ajudar?` },
                action: {
                    buttons: [
                        { type: 'reply', reply: { id: 'sim_falar', title: 'Falar agora' } },
                        { type: 'reply', reply: { id: 'nao_momento', title: 'Não agora' } }
                    ]
                }
            }
        };
        return whatsapp.sendPayload(contact.phone_e164, payload);
    },

    // Broadcast Runner
    // Iterates over contacts and schedules sends via p-limit
    broadcast: async (contacts: Contact[]) => {
        const promises = contacts.map(contact => {
            return limit(async () => {
                // Delay logic if needed for strict MPS: await new Promise(r => setTimeout(r, 1000/80));

                // Check window (Mock check - in real app would check DB last_interaction)
                // For now, always use Template as it's safer for initiation.
                // Or if 'horario_preferido' implies session... let's stick to Template for Disparos context.

                const result = await whatsapp.sendTemplate(contact);

                // Update status
                if (result.success) {
                    storage.updateContactStatus(contact.phone_e164, 'SENT', result.messageId);
                } else {
                    storage.updateContactStatus(contact.phone_e164, 'FAILED', undefined, result.error);
                }

                return result;
            });
        });

        // We don't await all here if we want background processing, but for simplicity let's return the promise array
        return Promise.all(promises);
    }
};
