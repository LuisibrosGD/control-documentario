import { useState, type FormEvent } from 'react';
import {
  DISCIPLINAS, ESTADOS, NOMBRE_DISCIPLINA, NOMBRE_TIPO, TIPOS,
  type Config, type Disciplina, type Documento, type Estado, type TipoDoc,
} from '../../../shared/tipos';
import { llamar } from '../api/cliente';
import { sumarDias } from '../../../shared/reglas';
import { hoyLima } from '../fecha';
import { sugerirCodigo } from '../util';
import { botonPrimario, botonSecundario, ErrorFormulario, estiloCampo, Modal } from './Modal';

interface Props {
  docs: Documento[];
  config: Config;
  editar?: Documento;
  onGuardado: (d: Documento) => void;
  onCerrar: () => void;
}

export function FormDocumento({ docs, config, editar, onGuardado, onCerrar }: Props) {
  const [disciplina, setDisciplina] = useState<Disciplina>(editar?.disciplina ?? 'ARQ');
  const [tipo, setTipo] = useState<TipoDoc>(editar?.tipo ?? 'PL');
  const [codigo, setCodigo] = useState(editar?.codigo ?? sugerirCodigo(docs, 'ARQ', 'PL'));
  const [codigoManual, setCodigoManual] = useState(false);
  const [titulo, setTitulo] = useState(editar?.titulo ?? '');
  const [responsable, setResponsable] = useState(editar?.responsable ?? config.responsables[0]?.nombre ?? '');
  const [fechaPrevista, setFechaPrevista] = useState(editar?.fechaPrevista ?? sumarDias(hoyLima(), 14));
  const [estado, setEstado] = useState<Estado>(editar?.estado ?? 'En elaboración');
  const [link, setLink] = useState(editar?.link ?? '');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  const cambiarClase = (d: Disciplina, t: TipoDoc) => {
    setDisciplina(d);
    setTipo(t);
    if (!codigoManual) setCodigo(sugerirCodigo(docs, d, t));
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const d = editar
        ? await llamar('actualizarDocumento', editar.codigo, { titulo, responsable, fechaPrevista, estado, link })
        : await llamar('crearDocumento', { codigo, titulo, disciplina, tipo, responsable, fechaPrevista, link });
      onGuardado(d);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  const etiqueta = 'block text-xs font-medium text-slate-600';
  return (
    <Modal titulo={editar ? `Editar ${editar.codigo}` : 'Nuevo documento'} onCerrar={onCerrar}>
      <form onSubmit={enviar} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className={etiqueta}>
          Disciplina
          <select value={disciplina} disabled={!!editar} onChange={(e) => cambiarClase(e.target.value as Disciplina, tipo)} className={estiloCampo}>
            {DISCIPLINAS.map((d) => <option key={d} value={d}>{d} – {NOMBRE_DISCIPLINA[d]}</option>)}
          </select>
        </label>
        <label className={etiqueta}>
          Tipo
          <select value={tipo} disabled={!!editar} onChange={(e) => cambiarClase(disciplina, e.target.value as TipoDoc)} className={estiloCampo}>
            {TIPOS.map((t) => <option key={t} value={t}>{t} – {NOMBRE_TIPO[t]}</option>)}
          </select>
        </label>
        <label className={`${etiqueta} sm:col-span-2`}>
          Código
          <input
            value={codigo}
            disabled={!!editar}
            onChange={(e) => { setCodigo(e.target.value); setCodigoManual(true); }}
            className={`${estiloCampo} font-mono uppercase`}
            required
          />
        </label>
        <label className={`${etiqueta} sm:col-span-2`}>
          Título
          <input value={titulo} onChange={(e) => setTitulo(e.target.value)} className={estiloCampo} required />
        </label>
        <label className={etiqueta}>
          Responsable
          <select value={responsable} onChange={(e) => setResponsable(e.target.value)} className={estiloCampo}>
            {config.responsables.map((r) => <option key={r.nombre}>{r.nombre}</option>)}
          </select>
        </label>
        <label className={etiqueta}>
          Fecha prevista
          <input type="date" value={fechaPrevista} onChange={(e) => setFechaPrevista(e.target.value)} className={estiloCampo} required />
        </label>
        {editar && (
          <label className={etiqueta}>
            Estado
            <select value={estado} onChange={(e) => setEstado(e.target.value as Estado)} className={estiloCampo}>
              {ESTADOS.map((x) => <option key={x}>{x}</option>)}
            </select>
          </label>
        )}
        <label className={`${etiqueta} ${editar ? '' : 'sm:col-span-2'}`}>
          Link al archivo (opcional)
          <input type="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://drive.google.com/…" className={estiloCampo} />
        </label>
        <div className="sm:col-span-2"><ErrorFormulario mensaje={error} /></div>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" onClick={onCerrar} className={botonSecundario}>Cancelar</button>
          <button type="submit" disabled={enviando} className={botonPrimario}>{enviando ? 'Procesando…' : 'Guardar'}</button>
        </div>
      </form>
    </Modal>
  );
}
