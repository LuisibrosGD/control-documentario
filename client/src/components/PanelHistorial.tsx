import { useEffect, useState } from 'react';
import { NOMBRE_DISCIPLINA, NOMBRE_TIPO, type Documento, type RevisionHistorial } from '../../../shared/tipos';
import { llamar } from '../api/cliente';
import { fechaCorta } from '../fecha';
import { EstadoBadge } from './EstadoBadge';
import { botonSecundario } from './Modal';

interface Props {
  doc: Documento;
  onEditar: () => void;
  onRevision: () => void;
  onCerrar: () => void;
}

export function PanelHistorial({ doc, onEditar, onRevision, onCerrar }: Props) {
  const [historial, setHistorial] = useState<RevisionHistorial[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    setHistorial(null);
    setError('');
    llamar('listarHistorial', doc.codigo)
      .then((h) => vigente && setHistorial(h))
      .catch((e: Error) => vigente && setError(e.message));
    return () => { vigente = false; };
  }, [doc.codigo, doc.revision, doc.actualizado]);

  return (
    <aside aria-label={`Historial ${doc.codigo}`} className="rounded-lg border border-slate-200 bg-white p-4 lg:sticky lg:top-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-xs text-slate-500">{doc.codigo}</p>
          <h3 className="font-semibold text-slate-800">{doc.titulo}</h3>
        </div>
        <button type="button" onClick={onCerrar} aria-label="Cerrar panel" className="text-xl leading-none text-slate-400 hover:text-slate-700">×</button>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
        <dt className="text-slate-500">Disciplina</dt><dd>{NOMBRE_DISCIPLINA[doc.disciplina]}</dd>
        <dt className="text-slate-500">Tipo</dt><dd>{NOMBRE_TIPO[doc.tipo]}</dd>
        <dt className="text-slate-500">Revisión</dt><dd className="font-semibold">{doc.revision}</dd>
        <dt className="text-slate-500">Estado</dt><dd><EstadoBadge estado={doc.estado} /></dd>
        <dt className="text-slate-500">Responsable</dt><dd>{doc.responsable}</dd>
        <dt className="text-slate-500">F. prevista</dt><dd>{fechaCorta(doc.fechaPrevista)}</dd>
        <dt className="text-slate-500">F. emisión</dt><dd>{fechaCorta(doc.fechaEmision)}</dd>
        {doc.link && (<><dt className="text-slate-500">Archivo</dt><dd><a href={doc.link} target="_blank" rel="noreferrer" className="text-blue-700 underline">Abrir</a></dd></>)}
      </dl>
      <div className="mt-3 flex gap-2">
        <button type="button" onClick={onEditar} className={botonSecundario}>Editar</button>
        <button type="button" onClick={onRevision} disabled={doc.estado === 'Anulado'} className={botonSecundario}>Nueva revisión</button>
      </div>
      <h4 className="mt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">Historial de revisiones</h4>
      {error && <p className="mt-2 text-sm text-red-700">{error}</p>}
      {!historial && !error && <p className="mt-2 text-sm text-slate-500">Cargando…</p>}
      <ol className="mt-2 space-y-2">
        {historial?.map((h, i) => (
          <li key={i} className="border-l-2 border-blue-200 pl-3 text-sm">
            <p><b>Rev. {h.revision}</b> <span className="text-slate-500">· {fechaCorta(h.fecha)}</span></p>
            <p className="text-slate-700">{h.descripcion}</p>
            <p className="text-xs text-slate-400">{h.usuario}</p>
          </li>
        ))}
      </ol>
    </aside>
  );
}
