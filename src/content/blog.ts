// Fuente única del blog: los artículos se escriben en la app (Admin › Portal)
// y la web los muestra. Los artículos locales quedan como respaldo y para las
// traducciones al inglés, que la app todavía no maneja.

import { fetchAppPost, fetchAppPosts } from '@/lib/d2f-app';
import { getLocalizedPost, getLocalizedPosts, type Post, type SupportedLocale } from './posts';

function byDateDesc(a: Post, b: Post) {
    return b.datePublished.localeCompare(a.datePublished);
}

/** Lista de artículos: los de la app primero; en inglés se usa la traducción local si existe. */
export async function listBlogPosts(locale: SupportedLocale = 'es'): Promise<Post[]> {
    const local = getLocalizedPosts(locale);
    const remote = await fetchAppPosts();
    if (!remote) return local;

    // En español manda la app; en inglés manda la traducción local
    const merged = new Map<string, Post>();
    const [first, second] = locale === 'en' ? [remote, local] : [local, remote];
    for (const p of first) merged.set(p.slug, p);
    for (const p of second) merged.set(p.slug, p);
    return [...merged.values()].sort(byDateDesc);
}

/** Un artículo: el de la app si existe; en inglés, la traducción local si existe. */
export async function findBlogPost(slug: string, locale: SupportedLocale = 'es'): Promise<Post | undefined> {
    const local = getLocalizedPost(slug, locale);
    if (locale === 'en' && local) return local;
    return (await fetchAppPost(slug)) ?? local;
}

/** URL absoluta de la imagen (las portadas de la app ya vienen absolutas). */
export function absoluteImage(image: string, baseUrl: string): string {
    return /^https?:\/\//.test(image) ? image : `${baseUrl}${image}`;
}

/** Artículos relacionados: los más recientes, sin el actual. */
export async function relatedBlogPosts(slug: string, locale: SupportedLocale = 'es', count = 2): Promise<Post[]> {
    return (await listBlogPosts(locale)).filter((p) => p.slug !== slug).slice(0, count);
}
