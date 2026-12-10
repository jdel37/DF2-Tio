// Conexión con la app D2F (plataforma de clientes).
// La web y la app son productos separados: la web atrae y vende, la app es
// donde el cliente opera. Comparten un solo backend: el de la app.
// Si NEXT_PUBLIC_D2F_APP_URL no está configurada, la web funciona como antes.

import type { Block, Post } from '@/content/posts';

/** Dirección pública de la app, sin barra final. Ej.: https://app.d2fgestion.com */
export const APP_URL = (process.env.NEXT_PUBLIC_D2F_APP_URL ?? '').trim().replace(/\/+$/, '');

export const appConnected = APP_URL.length > 0;

const API = `${APP_URL}/api/v1`;

/** Tiempo que la web guarda en caché el blog que viene de la app (segundos). */
export const BLOG_REVALIDATE = 600;

interface AppPostSummary {
    slug: string;
    title: string;
    excerpt: string;
    cover: string | null;
    coverAlt: string | null;
    readingMinutes: number;
    publishedAt: string;
    authorName: string;
}

interface AppPost extends AppPostSummary {
    description: string;
    body: Block[];
    keywords: string[];
    updatedAt: string;
}

const DEFAULT_IMAGE = '/images/strategic-planing.webp';

function toPost(p: AppPostSummary & Partial<AppPost>): Post {
    return {
        slug: p.slug,
        title: p.title,
        description: p.description ?? p.excerpt,
        keywords: p.keywords ?? [],
        datePublished: p.publishedAt,
        dateModified: p.updatedAt ?? p.publishedAt,
        // Las portadas viven en la app (rutas como /img/blog/x.webp)
        image: p.cover ? `${APP_URL}${p.cover}` : DEFAULT_IMAGE,
        imageAlt: p.coverAlt ?? p.title,
        readingTime: `${p.readingMinutes} min`,
        excerpt: p.excerpt,
        body: p.body ?? [],
    };
}

async function getJson<T>(path: string): Promise<T | null> {
    if (!appConnected) return null;
    try {
        const res = await fetch(`${API}${path}`, {
            headers: { Accept: 'application/json' },
            next: { revalidate: BLOG_REVALIDATE },
            signal: AbortSignal.timeout(5000),
        });
        if (!res.ok) return null;
        return (await res.json()) as T;
    } catch {
        // Si la app no responde, la web sigue con su contenido local
        return null;
    }
}

/** Artículos publicados en la app (resumen). null si la app no está disponible. */
export async function fetchAppPosts(): Promise<Post[] | null> {
    const rows = await getJson<AppPostSummary[]>('/portal/posts?limit=50');
    return rows ? rows.map(toPost) : null;
}

/** Un artículo completo publicado en la app. null si no existe o la app no responde. */
export async function fetchAppPost(slug: string): Promise<Post | null> {
    if (!/^[a-z0-9-]{1,100}$/.test(slug)) return null;
    const row = await getJson<AppPost>(`/portal/posts/${slug}`);
    return row ? toPost(row) : null;
}

/** Enlace a una pantalla de la app. Si la app está instalada, el teléfono la abre ahí. */
export function appLink(path: string, utm?: { campaign?: string; content?: string }): string | null {
    if (!appConnected) return null;
    const url = new URL(path, `${APP_URL}/`);
    url.searchParams.set('utm_source', 'web');
    if (utm?.campaign) url.searchParams.set('utm_campaign', utm.campaign);
    if (utm?.content) url.searchParams.set('utm_content', utm.content);
    return url.toString();
}
