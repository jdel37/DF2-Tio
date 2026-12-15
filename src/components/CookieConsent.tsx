"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

// Aviso de cookies (Ley 1581 de 2012 y guía de la SIC sobre cookies):
// la medición de Google Analytics solo se carga después de que la persona la acepta.
// La decisión se guarda en este navegador y se puede cambiar desde el pie de página.

const STORAGE_KEY = "d2f-cookies";
const OPEN_EVENT = "d2f:cookies";
type Choice = "aceptadas" | "rechazadas";

const APP_URL = (process.env.NEXT_PUBLIC_D2F_APP_URL ?? "").replace(/\/$/, "");
const POLICY_URL = APP_URL ? `${APP_URL}/politica-datos` : "mailto:d2fgestion@gmail.com";

export function openCookiePreferences() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export default function CookieConsent({ gaId }: { gaId: string }) {
  const [choice, setChoice] = useState<Choice | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      saved = null;
    }
    if (saved === "aceptadas" || saved === "rechazadas") setChoice(saved);
    else setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  const decide = (value: Choice) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      /* navegación privada: la decisión vale solo para esta visita */
    }
    if (value === "rechazadas" && choice === "aceptadas") {
      // Quitar cookies de Analytics ya creadas y recargar sin el script.
      document.cookie.split(";").forEach((c) => {
        const name = c.split("=")[0]?.trim();
        if (name && name.startsWith("_ga")) {
          const domain = window.location.hostname.replace(/^www\./, "");
          document.cookie = `${name}=; Max-Age=0; path=/`;
          document.cookie = `${name}=; Max-Age=0; path=/; domain=.${domain}`;
        }
      });
      window.localStorage.setItem(STORAGE_KEY, value);
      window.location.reload();
      return;
    }
    setChoice(value);
    setOpen(false);
  };

  return (
    <>
      {gaId && choice === "aceptadas" && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}', { anonymize_ip: true });
            `}
          </Script>
        </>
      )}
      {open && (
        <div
          role="dialog"
          aria-live="polite"
          aria-label="Uso de cookies"
          className="fixed inset-x-0 bottom-0 z-[100] p-3 sm:p-4"
        >
          <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:flex sm:items-center sm:gap-4">
            <p className="text-sm leading-relaxed text-slate-700">
              Usamos cookies propias necesarias para que el sitio funcione y, si lo aceptas,
              cookies de medición de Google Analytics para conocer cómo se usa el sitio. Puedes
              cambiar tu decisión cuando quieras desde el pie de página.{" "}
              <a
                href={POLICY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-[#1E76B8] underline"
              >
                Política de tratamiento de datos
              </a>
            </p>
            <div className="mt-3 flex shrink-0 gap-2 sm:mt-0">
              <button
                type="button"
                onClick={() => decide("rechazadas")}
                className="flex-1 rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Solo necesarias
              </button>
              <button
                type="button"
                onClick={() => decide("aceptadas")}
                className="flex-1 rounded-full bg-[#1E76B8] px-4 py-2 text-sm font-medium text-white hover:bg-[#17639b]"
              >
                Aceptar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
