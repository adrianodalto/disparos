
import { storage } from '@/lib/storage';
import { NextResponse } from 'next/server';

export async function GET() {
    const stats = storage.getStats();
    return NextResponse.json(stats);
}
