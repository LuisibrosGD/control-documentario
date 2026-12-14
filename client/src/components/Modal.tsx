import { useEffect, useId, type ReactNode } from 'react';

export function Modal({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: ReactNode }) {
  const id = useId();
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [onCerrar]);
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-4 sm:items-center">
      <div role="dialog" aria-modal="true" aria-labelledby={id} className="w-full max-w-lg rounded-lg bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <h2 id={id} className="text-base font-semibold text-slate-800">{titulo}</h2>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="text-xl leading-none text-slate-400 hover:text-slate-700">×</button>
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export function ErrorFormulario({ mensaje }: { mensaje: string }) {
  if (!mensaje) return null;
  return <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{mensaje}</p>;
}

export const estiloCampo =
  'mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';
export const estiloBoton =
  'inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-medium shadow-sm disabled:cursor-not-allowed disabled:opacity-50';
export const botonPrimario = `${estiloBoton} bg-blue-700 text-white hover:bg-blue-800`;
export const botonSecundario = `${estiloBoton} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`;
