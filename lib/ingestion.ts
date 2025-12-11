import * as XLSX from 'xlsx';
import { Contact } from './types';

export const parseContacts = async (fileBuffer: ArrayBuffer): Promise<Contact[]> => {
    const workbook = XLSX.read(fileBuffer, { type: 'array' });
    const sheetName = workbook.SheetNames[0]; // Assuming first sheet is 'base' or data
    const sheet = workbook.Sheets[sheetName];

    // Use header: 'A' to get raw array of arrays, or use json with header auto
    // We expect headers: phone_e164, nome, consentimento, ...
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const jsonData = XLSX.utils.sheet_to_json<any>(sheet);

    const contacts: Contact[] = jsonData.map((row) => {
        // Basic normalization of fields
        const phone = String(row.phone_e164 || '').trim().replace(/[^0-9+]/g, '');
        const consentRaw = row.consentimento;

        // Convert consent to boolean
        const consent =
            consentRaw === true ||
            String(consentRaw).toLowerCase() === 'true' ||
            String(consentRaw).toLowerCase() === 'sim' ||
            String(consentRaw) === '1';

        return {
            phone_e164: phone.startsWith('+') ? phone : `+${phone}`, // Ensure + prefix if missing but usually E164 expects +
            nome: row.nome,
            sobrenome: row.sobrenome,
            consentimento: consent,
            segmento: row.segmento,
            caminho_template: row.caminho_template,
            variavel1: row.variavel1,
            variavel2: row.variavel2,
            link_cta: row.link_cta,
            horario_preferido: row.horario_preferido,

            status: 'PENDING'
        };
    });

    // Filter invalid or no-consent
    // Rules:
    // 1. Must have valid E.164 (simple check: starts with +, >10 digits)
    // 2. Must have consent = true

    const validContacts = contacts.filter(c => {
        const isE164 = /^\+\d{10,15}$/.test(c.phone_e164);
        return isE164 && c.consentimento;
    });

    return validContacts;
};
