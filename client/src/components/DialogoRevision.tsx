import { useState, type FormEvent } from 'react';
import { siguienteRevision } from '../../../shared/reglas';
import type { Documento } from '../../../shared/tipos';
import { llamar } from '../api/cliente';
import { botonPrimario, botonSecundario, ErrorFormulario, estiloCampo, Modal } from './Modal';

export function DialogoRevision({ doc, onHecho, onCerrar }: { doc: Documento; onHecho: (d: Documento) => void; onCerrar: () => void }) {
  const [descripcion, setDescripcion] = useState('');
  const esLetra = /^[A-Z]$/.test(doc.revision);
  const [aConstruccion, setAConstruccion] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  let siguiente = '';
  try {
    siguiente = siguienteRevision(doc.revision, aConstruccion);
  } catch (e) {
    siguiente = '—';
  }

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      onHecho(await llamar('nuevaRevision', doc.codigo, descripcion, aConstruccion));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal titulo={`Nueva revisión – ${doc.codigo}`} onCerrar={onCerrar}>
      <form onSubmit={enviar} className="space-y-3">
        <p className="text-sm text-slate-600">
          Revisión actual <b>{doc.revision}</b> → nueva revisión <b>{siguiente}</b>. El estado volverá a “En elaboración”.
        </p>
        <label className="block text-xs font-medium text-slate-600">
          Descripción del cambio
          <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} rows={3} className={estiloCampo} required />
        </label>
        {esLetra && (
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={aConstruccion} onChange={(e) => setAConstruccion(e.target.checked)} className="h-4 w-4 accent-blue-700" />
            Emitir para construcción (pasa a revisión numérica)
          </label>
        )}
        <ErrorFormulario mensaje={error} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCerrar} className={botonSecundario}>Cancelar</button>
          <button type="submit" disabled={enviando} className={botonPrimario}>{enviando ? 'Procesando…' : 'Crear revisión'}</button>
        </div>
      </form>
    </Modal>
  );
}
