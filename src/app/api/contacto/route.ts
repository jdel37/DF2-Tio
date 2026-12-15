// Formulario de contacto de la web → bandeja de contactos de la app D2F
// (Admin › Portal › Contactos). El envío pasa por el servidor de la web para
// no exponer la clave compartida y para enviar la IP real del visitante, que
// la app usa para limitar envíos abusivos.
//
// Además, si hay una cuenta de correo configurada (CONTACT_SMTP_USER y
// CONTACT_SMTP_PASS, p. ej. el Gmail de D2F con una contraseña de aplicación),
// cada mensaje se envía por correo a CONTACT_TO desde el servidor.
//
// Si no hay ni app ni correo configurados, o ambos fallan, se contesta 503 con
// { fallback: true }; el navegador solo intenta FormSubmit si D2F lo activó
// (NEXT_PUBLIC_CONTACT_FORMSUBMIT=true).

import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
import { APP_URL, appConnected } from '@/lib/d2f-app';

const WEB_KEY = process.env.D2F_WEB_KEY ?? '';
const SMTP_USER = process.env.CONTACT_SMTP_USER ?? '';
const SMTP_PASS = (process.env.CONTACT_SMTP_PASS ?? '').replace(/\s+/g, '');
const SMTP_HOST = process.env.CONTACT_SMTP_HOST ?? 'smtp.gmail.com';
const MAIL_TO = process.env.CONTACT_TO ?? 'd2fgestion@gmail.com';
const mailConfigured = SMTP_USER.length > 0 && SMTP_PASS.length > 0;

const escapeHtml = (v: string) =>
    v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

async function sendMail(lead: { name: string; email: string; phone: string; company: string; message: string; sourcePage: string }) {
    const transport = nodemailer.createTransport({
        host: SMTP_HOST, port: 465, secure: true,
        auth: { user: SMTP_USER, pass: SMTP_PASS },
        connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 15000,
    });
    const rows: [string, string][] = [
        ['Nombre', lead.name], ['Correo', lead.email], ['Teléfono', lead.phone], ['Empresa', lead.company],
        ['Página', lead.sourcePage],
    ];
    const text = rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n') + `\n\n${lead.message}`;
    const html = `<table cellpadding="6" style="font-family:Arial,sans-serif;font-size:14px">${rows
        .filter(([, v]) => v).map(([k, v]) => `<tr><td><b>${k}</b></td><td>${escapeHtml(v)}</td></tr>`).join('')}</table>`
        + `<p style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap">${escapeHtml(lead.message)}</p>`;
    await transport.sendMail({
        from: `"Web D2F" <${SMTP_USER}>`,
        to: MAIL_TO,
        replyTo: { name: lead.name, address: lead.email },
        subject: `Nuevo mensaje de ${lead.name.replace(/[\r\n]+/g, ' ')} - Web D2F`,
        text, html,
    });
}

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
    const toApp = appConnected && WEB_KEY.length > 0;
    if (!toApp && !mailConfigured) return fallback();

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

    // Validación mínima antes de enviar por correo (la app valida por su cuenta)
    if (!lead.consent) {
        return NextResponse.json({ message: 'Debes aceptar la política de tratamiento de datos' }, { status: 400 });
    }
    if (lead.name.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email) || message.length < 2) {
        return NextResponse.json({ message: 'Revisa tu nombre, correo y mensaje.' }, { status: 400 });
    }
    // Campo trampa lleno: robot. Se responde igual, sin enviar nada.
    if (lead.website) return NextResponse.json({ ok: true }, { status: 201 });

    let delivered = false;

    if (toApp) {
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
            if (res.ok) delivered = true;
            else if (res.status < 500) {
                // Errores de validación o límite de envíos: se muestra el mensaje de la app
                const data = (await res.json().catch(() => ({}))) as { message?: unknown; issues?: { message?: unknown }[] };
                const msg = data.issues?.[0]?.message ?? data.message;
                return NextResponse.json(
                    { message: typeof msg === 'string' ? msg : 'Revisa los datos e intenta de nuevo.' },
                    { status: res.status },
                );
            }
        } catch {
            // La app no respondió: se intenta por correo
        }
    }

    if (mailConfigured) {
        try {
            await sendMail({ ...lead, message: lead.message });
            delivered = true;
        } catch (e) {
            console.error('[contacto] no se pudo enviar el correo:', (e as Error).message);
        }
    }

    return delivered ? NextResponse.json({ ok: true }, { status: 201 }) : fallback();
}
