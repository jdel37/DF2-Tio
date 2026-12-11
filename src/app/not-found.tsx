import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, Home, Mail, Newspaper } from 'lucide-react';

export const metadata: Metadata = {
    title: 'Página no encontrada',
    robots: { index: false, follow: true },
};

const LINKS = [
    { href: '/', label: 'Ir al inicio', text: 'Servicios, planes y quiénes somos', icon: Home },
    { href: '/blog', label: 'Leer el blog', text: 'Guías de gestión, estrategia y crecimiento', icon: Newspaper },
    { href: '/#contacto', label: 'Escribirnos', text: 'Cuéntanos qué necesita tu empresa', icon: Mail },
];

/** 404 en español con la marca D2F y salidas útiles (antes mostraba la página genérica en inglés). */
export default function NotFound() {
    return (
        <main className="min-h-screen bg-white">
            <header className="py-16 sm:py-20" style={{ background: 'linear-gradient(160deg, #071d30 0%, #10497a 100%)' }}>
                <div className="container mx-auto max-w-3xl px-5 sm:px-6">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/images/logo-web.webp" alt="D2F Consulting" width={48} height={47} className="mb-8 h-12 w-12 rounded-xl bg-white p-1.5" />
                    <div className="mb-4 flex items-center gap-3">
                        <div className="h-1 w-10 rounded-full bg-[#DF1021]" />
                        <span className="text-xs font-bold uppercase tracking-widest text-white/80">Error 404</span>
                    </div>
                    <h1 className="text-3xl font-black leading-tight text-white sm:text-4xl" style={{ fontFamily: 'Poppins, sans-serif' }}>
                        No encontramos esta página
                    </h1>
                    <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
                        Puede que el enlace haya cambiado o que la dirección tenga un error. Estas opciones te pueden servir:
                    </p>
                </div>
            </header>
            <nav aria-label="Opciones" className="container mx-auto -mt-8 max-w-3xl px-5 pb-16 sm:px-6">
                <ul className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-lg">
                    {LINKS.map(({ href, label, text, icon: Icon }) => (
                        <li key={href}>
                            <Link href={href} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-gray-50">
                                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#1E76B8]/10 text-[#1E76B8]" aria-hidden="true">
                                    <Icon size={20} />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block font-semibold text-gray-900">{label}</span>
                                    <span className="block text-sm text-gray-500">{text}</span>
                                </span>
                                <ArrowRight size={18} className="shrink-0 text-gray-400" aria-hidden="true" />
                            </Link>
                        </li>
                    ))}
                </ul>
            </nav>
        </main>
    );
}
