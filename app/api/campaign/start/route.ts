
import { storage } from '@/lib/storage';
import { whatsapp } from '@/lib/whatsapp';
import { NextResponse } from 'next/server';

export async function POST() {
    const contacts = storage.getContacts();

    if (contacts.length === 0) {
        return NextResponse.json({ error: 'No contacts loaded' }, { status: 400 });
    }

    // Trigger background broadcast
    // In Next.js Serverless, background tasks can be tricky.
    // For this local/long-running agent task, we just fire promise and don't await fully
    // or we await if the list is small. 
    // For proper implementation, we should use a Queue (BullMQ) or separate worker.
    // Here we will fire the broadcast logic.

    whatsapp.broadcast(contacts).then(() => {
        console.log('Broadcast finished');
    }).catch(err => console.error('Broadcast failed', err));

    return NextResponse.json({ message: 'Campaign started', total: contacts.length });
}
