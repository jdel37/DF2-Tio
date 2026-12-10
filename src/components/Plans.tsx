"use client";

// Planes de la app D2F en la web. "Contratar" abre la página de pago de la
// app (/contratar), donde la persona crea su cuenta y paga con Wompi.
// Si la web no está conectada con la app, la sección no aparece.
import { useEffect, useState } from "react";
import { ArrowRight, Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { appConnected, appLink } from "@/lib/d2f-app";

interface Plan {
    code: string; name: string; clientKind: string; period: "mensual" | "anual";
    priceCop: number; features: string[]; highlight: boolean;
}

const cop = (n: number) =>
    new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);

export default function Plans() {
    const { i18n } = useTranslation();
    const en = i18n.language?.startsWith("en");
    const [plans, setPlans] = useState<Plan[]>([]);

    useEffect(() => {
        if (!appConnected) return;
        fetch("/api/planes").then((r) => r.json()).then((p: Plan[]) => setPlans(Array.isArray(p) ? p : [])).catch(() => undefined);
    }, []);

    if (plans.length === 0) return null;

    return (
        <section id="planes" className="py-16 sm:py-24 bg-[#f6f8fb]" aria-label={en ? "Plans" : "Planes"}>
            <div className="container mx-auto px-4 sm:px-6 max-w-6xl">
                <div className="text-center mb-10 sm:mb-14">
                    <div className="flex items-center justify-center gap-3 mb-4">
                        <div className="w-10 h-1 rounded-full bg-[#DF1021]" />
                        <span className="text-[#DF1021] font-bold text-xs uppercase tracking-widest">{en ? "Plans" : "Planes"}</span>
                        <div className="w-10 h-1 rounded-full bg-[#DF1021]" />
                    </div>
                    <h2 className="text-3xl sm:text-4xl font-black text-gray-900" style={{ fontFamily: "Poppins, sans-serif" }}>
                        {en ? "Work with D2F from the app" : "Trabaja con D2F desde la app"}
                    </h2>
                    <p className="text-gray-600 mt-4 max-w-2xl mx-auto text-sm sm:text-base">
                        {en
                            ? "Diagnostics, Academy, legal advice and design requests in one place. Subscribe here and manage everything from the D2F app."
                            : "Diagnósticos, Academia, asesoría jurídica y solicitudes de diseño en un solo lugar. Contrata aquí y gestiona todo desde la app D2F."}
                    </p>
                </div>

                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {plans.map((p) => {
                        const href = appLink(`/contratar?plan=${encodeURIComponent(p.code)}`, { campaign: "planes-web", content: p.code });
                        return (
                            <article key={p.code}
                                className={`flex flex-col rounded-2xl bg-white p-6 ${p.highlight ? "border-2 border-[#1E76B8] shadow-xl" : "border border-gray-100 shadow-sm"}`}>
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="text-lg font-bold text-gray-900" style={{ fontFamily: "Poppins, sans-serif" }}>{p.name}</h3>
                                    {p.highlight && (
                                        <span className="rounded-full bg-[#071d30] px-3 py-1 text-xs font-semibold text-white">
                                            {en ? "Recommended" : "Recomendado"}
                                        </span>
                                    )}
                                </div>
                                <p className="mt-3">
                                    <span className="text-3xl font-black text-[#1E76B8]">{cop(p.priceCop)}</span>
                                    <span className="text-sm text-gray-500"> / {p.period === "anual" ? (en ? "year" : "año") : (en ? "month" : "mes")}</span>
                                </p>
                                <ul className="mt-5 space-y-2.5 text-sm text-gray-700 flex-1">
                                    {p.features.map((f) => (
                                        <li key={f} className="flex gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-[#1E76B8]" />{f}</li>
                                    ))}
                                </ul>
                                {href && (
                                    <a href={href}
                                        className={`mt-6 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold transition-transform hover:-translate-y-0.5 ${p.highlight ? "text-white" : "text-[#1E76B8] border-2 border-[#1E76B8]"}`}
                                        style={p.highlight ? { background: "linear-gradient(135deg, #DF1021, #b80d1a)" } : undefined}>
                                        {en ? "Subscribe" : "Contratar"} <ArrowRight size={16} />
                                    </a>
                                )}
                            </article>
                        );
                    })}
                </div>
                <p className="mt-8 text-center text-xs text-gray-500">
                    {en
                        ? "Secure payment with Wompi (card, PSE, Nequi). Prices in Colombian pesos."
                        : "Pago seguro con Wompi (tarjeta, PSE, Nequi). Valores en pesos colombianos."}
                </p>
            </div>
        </section>
    );
}
