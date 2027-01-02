'use client';

import { useEffect, useState } from 'react';
import Script from 'next/script';

declare global {
  interface Window {
    Telegram?: {
      WebApp?: {
        initData: string;
        ready: () => void;
        expand: () => void;
      };
    };
  }
}

export default function AfinidadNocturnaHome() {
  const [status, setStatus] = useState('Esperando la validación segura de Telegram…');
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const webApp = window.Telegram?.WebApp;
    if (!webApp?.initData) {
      setStatus('Para ingresar, abrí esta Mini App desde el botón de tu bot de Telegram.');
      return;
    }

    webApp.ready();
    webApp.expand();

    fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ initData: webApp.initData }),
      credentials: 'same-origin',
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'No se pudo validar el acceso.');
        setAuthorized(true);
        setStatus(`Acceso privado habilitado${data.firstName ? `, ${data.firstName}` : ''}.`);
      })
      .catch((error: Error) => setStatus(error.message));
  }, []);

  return (
    <>
      <Script src="https://telegram.org/js/telegram-web-app.js" strategy="beforeInteractive" />
      <main className="min-h-screen bg-[#09070f] text-[#f2edf8] flex items-center justify-center px-6 py-12">
        <section className="w-full max-w-xl rounded-3xl border border-[#76618d]/40 bg-gradient-to-b from-[#1b1425] to-[#0d0a13] p-8 shadow-2xl">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-5 h-px w-20 bg-[#b8a4ce]" />
            <p className="text-xs uppercase tracking-[0.45em] text-[#b8a4ce]">Un espacio privado +18</p>
            <h1 className="mt-4 text-4xl font-light tracking-[0.12em]">AFINIDAD <span className="text-[#b8a4ce]">NOCTURNA</span></h1>
            <p className="mt-3 text-sm text-[#c7bdcf]">Conexiones, complicidad y encuentros con respeto y consentimiento.</p>
            <div className="mx-auto mt-6 h-px w-20 bg-[#b8a4ce]" />
          </div>
          <div className="rounded-2xl border border-[#76618d]/30 bg-black/25 p-5 text-center">
            <div className="mb-3 text-2xl">{authorized ? '✦' : '🔒'}</div>
            <p className="text-sm leading-6 text-[#ded5e7]" role="status">{status}</p>
            {authorized && <p className="mt-4 text-xs uppercase tracking-[0.25em] text-[#b8a4ce]">Acceso de administrador verificado</p>}
          </div>
          <p className="mt-7 text-center text-[11px] leading-5 text-[#91869b]">Acceso de prueba restringido. Tu identidad de Telegram no se muestra públicamente.</p>
        </section>
      </main>
    </>
  );
}
