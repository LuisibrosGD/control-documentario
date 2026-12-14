import { useEffect } from 'react';
import { clases } from '../util';

export interface AvisoDatos {
  tipo: 'ok' | 'error';
  texto: string;
  link?: { url: string; texto: string };
}

export function Aviso({ aviso, onCerrar }: { aviso: AvisoDatos | null; onCerrar: () => void }) {
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(onCerrar, 8000);
    return () => clearTimeout(t);
  }, [aviso, onCerrar]);
  if (!aviso) return null;
  return (
    <div
      role="status"
      className={clases(
        'fixed bottom-4 right-4 z-50 max-w-sm rounded-lg px-4 py-3 text-sm shadow-lg',
        aviso.tipo === 'ok' ? 'bg-emerald-700 text-white' : 'bg-red-700 text-white',
      )}
    >
      <div className="flex items-start gap-3">
        <span className="flex-1">
          {aviso.texto}
          {aviso.link && (
            <>
              {' '}
              <a href={aviso.link.url} target="_blank" rel="noreferrer" className="font-semibold underline">{aviso.link.texto}</a>
            </>
          )}
        </span>
        <button type="button" onClick={onCerrar} aria-label="Cerrar aviso" className="opacity-80 hover:opacity-100">×</button>
      </div>
    </div>
  );
}
