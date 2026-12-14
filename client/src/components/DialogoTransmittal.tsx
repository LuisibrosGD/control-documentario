import { useState, type FormEvent } from 'react';
import type { Config, Documento, Transmittal } from '../../../shared/tipos';
import { llamar } from '../api/cliente';
import { botonPrimario, botonSecundario, ErrorFormulario, estiloCampo, Modal } from './Modal';

interface Props {
  docs: Documento[];
  config: Config;
  onEmitido: (t: Transmittal) => void;
  onCerrar: () => void;
}

export function DialogoTransmittal({ docs, config, onEmitido, onCerrar }: Props) {
  const [email, setEmail] = useState(config.destinatarios[0]?.email ?? '');
  const [comentario, setComentario] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      onEmitido(await llamar('emitirTransmittal', { codigos: docs.map((d) => d.codigo), destinatarioEmail: email, comentario }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal titulo="Nuevo transmittal" onCerrar={onCerrar}>
      <form onSubmit={enviar} className="space-y-3">
        <div className="max-h-56 overflow-y-auto rounded-md border border-slate-200">
          <table className="min-w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
              <tr><th className="px-3 py-1.5">Código</th><th className="px-3 py-1.5">Título</th><th className="px-3 py-1.5">Rev.</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {docs.map((d) => (
                <tr key={d.codigo}>
                  <td className="whitespace-nowrap px-3 py-1.5 font-mono text-xs">{d.codigo}</td>
                  <td className="px-3 py-1.5">{d.titulo}</td>
                  <td className="px-3 py-1.5 text-center font-semibold">{d.revision}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <label className="block text-xs font-medium text-slate-600">
          Destinatario
          <select value={email} onChange={(e) => setEmail(e.target.value)} className={estiloCampo}>
            {config.destinatarios.map((d) => <option key={d.email} value={d.email}>{d.nombre} – {d.empresa}</option>)}
          </select>
        </label>
        <label className="block text-xs font-medium text-slate-600">
          Comentario (opcional)
          <textarea value={comentario} onChange={(e) => setComentario(e.target.value)} rows={2} className={estiloCampo} />
        </label>
        <p className="text-xs text-slate-500">Se generará el PDF, se enviará por correo y los documentos quedarán como “Emitido”.</p>
        <ErrorFormulario mensaje={error} />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onCerrar} className={botonSecundario}>Cancelar</button>
          <button type="submit" disabled={enviando} className={botonPrimario}>{enviando ? 'Procesando…' : 'Generar y enviar'}</button>
        </div>
      </form>
    </Modal>
  );
}
