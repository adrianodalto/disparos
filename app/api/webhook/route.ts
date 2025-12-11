
import { config } from '@/lib/config';
import { storage } from '@/lib/storage';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
    const searchParams = request.nextUrl.searchParams;
    const mode = searchParams.get('hub.mode');
    const token = searchParams.get('hub.verify_token');
    const challenge = searchParams.get('hub.challenge');

    if (mode && token) {
        if (mode === 'subscribe' && token === config.verifyToken) {
            console.log('WEBHOOK_VERIFIED');
            return new NextResponse(challenge, { status: 200 });
        } else {
            return new NextResponse('Forbidden', { status: 403 });
        }
    }
    return new NextResponse('Bad Request', { status: 400 });
}

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        if (body.object) {
            if (body.entry && body.entry[0].changes && body.entry[0].changes[0].value.messages && body.entry[0].changes[0].value.messages[0]) {
                // Handle incoming messages
                const message = body.entry[0].changes[0].value.messages[0];
                const from = message.from;
                const type = message.type;

                // Simple Opt-out Logic
                if (type === 'text') {
                    const text = message.text.body.toLowerCase();
                    if (['stop', 'parar', 'cancelar', 'sair'].includes(text)) {
                        storage.updateContactStatus('+' + from, 'OPT_OUT', undefined, 'User requested stop');
                        console.log(`User ${from} opted out.`);
                    }
                }

                // Handle Button Reply
                if (type === 'interactive' && message.interactive.type === 'button_reply') {
                    const btnId = message.interactive.button_reply.id;
                    console.log(`User ${from} clicked button ${btnId}`);
                    // Logic to update state or trigger next flow could go here
                }
            }

            if (body.entry && body.entry[0].changes && body.entry[0].changes[0].value.statuses && body.entry[0].changes[0].value.statuses[0]) {
                // Handle statuses
                const statusObj = body.entry[0].changes[0].value.statuses[0];
                const status = statusObj.status; // sent, delivered, read, failed
                const recipientId = statusObj.recipient_id; // Phone number without + usually? Meta varies.

                // Meta returns recipient_id usually as the phone number. 
                // We stored as +E164. We might need to match fuzzy or ensure + is stripped/added.
                // Usually Meta returns pure digits.

                storage.updateContactStatus('+' + recipientId, status.toUpperCase() as any);

                if (status === 'failed') {
                    console.error('Message failed:', statusObj.errors);
                }
            }

            return new NextResponse('EVENT_RECEIVED', { status: 200 });
        }

        return new NextResponse('Not Found', { status: 404 });
    } catch (error) {
        console.error('Webhook Error:', error);
        return new NextResponse('Internal Server Error', { status: 500 });
    }
}
