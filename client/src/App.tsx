import { useCallback, useState } from 'react';
import { estaAtrasado } from '../../shared/reglas';
import type { Transmittal } from '../../shared/tipos';
import { Aviso, type AvisoDatos } from './components/Aviso';
import { botonPrimario } from './components/Modal';
import { hoyLima } from './fecha';
import { useDatos } from './hooks/useDatos';
import { DocumentosPage } from './pages/DocumentosPage';
import { TransmittalsPage } from './pages/TransmittalsPage';
import { clases } from './util';

type Pestana = 'documentos' | 'transmittals';

export default function App() {
  const { docs, config, transmittals, errorCarga, cargar, recargarDocs, recargarTransmittals } = useDatos();
  const [pestana, setPestana] = useState<Pestana>('documentos');
  const [aviso, setAviso] = useState<AvisoDatos | null>(null);
  const cerrarAviso = useCallback(() => setAviso(null), []);

  const alEmitir = async (t: Transmittal) => {
    await Promise.all([recargarDocs(), recargarTransmittals()]);
    setAviso({
      tipo: 'ok',
      texto: `Transmittal ${t.numero} emitido y enviado a ${t.destinatario}.`,
      link: t.pdfUrl.startsWith('http') ? { url: t.pdfUrl, texto: 'Ver PDF' } : undefined,
    });
  };

  const atrasados = docs?.filter((d) => estaAtrasado(d, hoyLima())).length ?? 0;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <div className="flex-1">
            <p className="text-xs uppercase tracking-widest text-slate-400">Control documentario</p>
            <h1 className="text-lg font-semibold">{config?.proyecto ?? 'Cargando…'}</h1>
            {config && <p className="text-xs text-slate-400">Cliente: {config.cliente}</p>}
          </div>
          {docs && (
            <dl className="flex gap-6 text-center">
              <div><dt className="text-xs text-slate-400">Documentos</dt><dd className="text-xl font-semibold">{docs.length}</dd></div>
              <div><dt className="text-xs text-slate-400">Atrasados</dt><dd data-testid="contador-atrasados" className={clases('text-xl font-semibold', atrasados > 0 && 'text-red-400')}>{atrasados}</dd></div>
              <div><dt className="text-xs text-slate-400">Transmittals</dt><dd className="text-xl font-semibold">{transmittals.length}</dd></div>
            </dl>
          )}
        </div>
        <nav role="tablist" className="mx-auto flex max-w-7xl gap-1 px-4">
          {(['documentos', 'transmittals'] as Pestana[]).map((p) => (
            <button
              key={p}
              role="tab"
              type="button"
              aria-selected={pestana === p}
              onClick={() => setPestana(p)}
              className={clases('rounded-t-md px-4 py-2 text-sm font-medium', pestana === p ? 'bg-slate-100 text-slate-900' : 'text-slate-300 hover:text-white')}
            >
              {p === 'documentos' ? 'Documentos' : 'Transmittals'}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5">
        {errorCarga ? (
          <div className="rounded-lg bg-red-50 p-6 text-red-800">
            <p className="font-semibold">No se pudieron cargar los datos.</p>
            <p className="mt-1 text-sm">{errorCarga}</p>
            <button type="button" onClick={() => void cargar()} className={`${botonPrimario} mt-3`}>Reintentar</button>
          </div>
        ) : !docs || !config ? (
          <p className="py-10 text-center text-slate-500">Cargando documentos…</p>
        ) : pestana === 'documentos' ? (
          <DocumentosPage docs={docs} config={config} onCambio={recargarDocs} onTransmittal={alEmitir} avisar={setAviso} />
        ) : (
          <TransmittalsPage transmittals={transmittals} />
        )}
      </main>

      <footer className="pb-6 text-center text-xs text-slate-400">
        Demo con datos ficticios · Los correos solo llegan al dueño de la demo · Los datos se restauran cada noche
      </footer>
      <Aviso aviso={aviso} onCerrar={cerrarAviso} />
    </div>
  );
}
