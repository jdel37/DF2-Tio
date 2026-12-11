// Planes vigentes de la app D2F, para la sección "Planes" de la web.
// Se sirven desde la web para no depender de CORS y quedan en caché 10 min.
import { NextResponse } from 'next/server';
import { APP_URL, appConnected } from '@/lib/d2f-app';

export const revalidate = 600;

export async function GET() {
    if (!appConnected) return NextResponse.json([]);
    try {
        const res = await fetch(`${APP_URL}/api/v1/portal/plans`, {
            headers: { Accept: 'application/json' },
            next: { revalidate: 600 },
            signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return NextResponse.json([]);
        return NextResponse.json(await res.json());
    } catch {
        return NextResponse.json([]);
    }
}
