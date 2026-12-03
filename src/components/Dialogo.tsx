"use client";

import { useEffect } from "react";

/**
 * Ventana de confirmación propia (reemplaza confirm() del navegador).
 * Se cierra con Escape o con "Cancelar".
 */
export function Dialogo({
  titulo,
  children,
  textoConfirmar,
  ocupado = false,
  onConfirmar,
  onCancelar,
}: {
  titulo: string;
  children?: React.ReactNode;
  textoConfirmar: string;
  /** true mientras se envía la petición: desactiva los botones. */
  ocupado?: boolean;
  onConfirmar: () => void;
  onCancelar: () => void;
}) {
  // Cerrar con la tecla Escape
  useEffect(() => {
    const alPresionar = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !ocupado) onCancelar();
    };
    window.addEventListener("keydown", alPresionar);
    return () => window.removeEventListener("keydown", alPresionar);
  }, [ocupado, onCancelar]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialogo-titulo"
        className="w-full max-w-md rounded-card bg-surface p-6"
      >
        <h2 id="dialogo-titulo" className="text-lg font-semibold text-fg">
          {titulo}
        </h2>
        <div className="mt-2 space-y-3 text-sm text-fg-muted">{children}</div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button className="btn-secondary" onClick={onCancelar} disabled={ocupado}>
            Cancelar
          </button>
          <button className="btn-primary" onClick={onConfirmar} disabled={ocupado} autoFocus>
            {ocupado ? "Enviando…" : textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
