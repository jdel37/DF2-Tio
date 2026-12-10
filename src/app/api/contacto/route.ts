// Formulario de contacto de la web → bandeja de contactos de la app D2F
// (Admin › Portal › Contactos). El envío pasa por el servidor de la web para
// no exponer la clave compartida y para enviar la IP real del visitante, que
// la app usa para limitar envíos abusivos.
//
// Si la app no está configurada o no responde, se contesta 503 con
// { fallback: true } y el navegador usa el envío por correo de siempre.

import { NextResponse } from 'next/server';
import { APP_URL, appConnected } from '@/lib/d2f-app';

const WEB_KEY = process.env.D2F_WEB_KEY ?? '';

// Opciones del formulario de la web (mismo orden que contact.serviceOptions)
const INTEREST_BY_OPTION = ['consultoria', 'consultoria', 'consultoria', 'grafica', 'franquicias', 'academia'] as const;

interface ContactBody {
    name?: unknown; email?: unknown; phone?: unknown; company?: unknown; message?: unknown;
    services?: unknown; serviceLabels?: unknown; consent?: unknown; website?: unknown;
    page?: unknown; utm?: unknown;
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function fallback() {
    return NextResponse.json({ fallback: true }, { status: 503 });
}

export async function POST(req: Request) {
    if (!appConnected || !WEB_KEY) return fallback();

    let b: ContactBody;
    try {
        b = (await req.json()) as ContactBody;
    } catch {
        return NextResponse.json({ message: 'Solicitud inválida' }, { status: 400 });
    }

    const options = Array.isArray(b.services)
        ? b.services.filter((n): n is number => Number.isInteger(n) && n >= 0 && n < INTEREST_BY_OPTION.length)
        : [];
    const interests = [...new Set(options.map((n) => INTEREST_BY_OPTION[n]))];
    const labels = Array.isArray(b.serviceLabels) ? b.serviceLabels.map((l) => str(l, 60)).filter(Boolean) : [];
    const message = str(b.message, 2800);
    const utm = (b.utm && typeof b.utm === 'object' ? b.utm : {}) as Record<string, unknown>;

    const lead = {
        name: str(b.name, 120),
        email: str(b.email, 254),
        phone: str(b.phone, 30),
        company: str(b.company, 160),
        interest: interests.length === 1 ? interests[0] : 'otro',
        // Los servicios elegidos quedan visibles para el equipo junto al mensaje
        message: labels.length ? `${message}\n\nServicios de interés: ${labels.join(', ')}` : message,
        consent: b.consent === true,
        policyVersion: '2026-12',
        website: str(b.website, 200),
        // Origen del contacto (la app lo guarda desde la versión que lo soporta)
        source: 'web',
        sourcePage: str(b.page, 200),
        utmSource: str(utm.source, 80),
        utmMedium: str(utm.medium, 80),
        utmCampaign: str(utm.campaign, 120),
    };

    const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';

    try {
        const res = await fetch(`${APP_URL}/api/v1/portal/leads`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
                'X-D2F-Web-Key': WEB_KEY,
                'X-D2F-Client-Ip': ip,
            },
            body: JSON.stringify(lead),
            signal: AbortSignal.timeout(8000),
            cache: 'no-store',
        });
        if (res.ok) return NextResponse.json({ ok: true }, { status: 201 });
        if (res.status >= 500) return fallback();
        // Errores de validación o límite de envíos: se muestra el mensaje de la app
        const data = (await res.json().catch(() => ({}))) as { message?: unknown; issues?: { message?: unknown }[] };
        const msg = data.issues?.[0]?.message ?? data.message;
        return NextResponse.json(
            { message: typeof msg === 'string' ? msg : 'Revisa los datos e intenta de nuevo.' },
            { status: res.status },
        );
    } catch {
        return fallback();
    }
}
