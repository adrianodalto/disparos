
import { parseContacts } from '@/lib/ingestion';
import { storage } from '@/lib/storage';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
    try {
        const formData = await request.formData();
        const file = formData.get('file') as File;

        if (!file) {
            return new NextResponse('No file uploaded', { status: 400 });
        }

        const arrayBuffer = await file.arrayBuffer();
        const contacts = await parseContacts(arrayBuffer);

        // Validate if any contacts found
        if (contacts.length === 0) {
            return NextResponse.json({ error: 'No valid contacts found (check E.164 format and consent)' }, { status: 400 });
        }

        storage.setContacts(contacts);

        return NextResponse.json({
            count: contacts.length,
            preview: contacts.slice(0, 5)
        });
    } catch (error: any) {
        console.error('Upload Error:', error);
        return new NextResponse(error.message || 'Internal Server Error', { status: 500 });
    }
}
