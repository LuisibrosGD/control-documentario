import { estaAtrasado } from '../../../shared/reglas';
import type { Documento, FechaISO } from '../../../shared/tipos';
import { fechaCorta } from '../fecha';
import { clases } from '../util';
import { EstadoBadge } from './EstadoBadge';

export type Columna = 'codigo' | 'titulo' | 'disciplina' | 'revision' | 'estado' | 'responsable' | 'fechaPrevista' | 'ultimoTransmittal';
export interface Orden { columna: Columna; asc: boolean }

const COLUMNAS: [Columna, string][] = [
  ['codigo', 'Código'],
  ['titulo', 'Título'],
  ['disciplina', 'Disc.'],
  ['revision', 'Rev.'],
  ['estado', 'Estado'],
  ['responsable', 'Responsable'],
  ['fechaPrevista', 'F. prevista'],
  ['ultimoTransmittal', 'Últ. TR'],
];

export function ordenar(docs: Documento[], o: Orden): Documento[] {
  return [...docs].sort((a, b) => {
    const r = a[o.columna].localeCompare(b[o.columna], 'es', { numeric: true });
    return o.asc ? r : -r;
  });
}

interface Props {
  docs: Documento[];
  hoy: FechaISO;
  seleccion: Set<string>;
  onSeleccion: (s: Set<string>) => void;
  onAbrir: (d: Documento) => void;
  abierto?: string;
  orden: Orden;
  onOrden: (o: Orden) => void;
}

export function TablaDocumentos({ docs, hoy, seleccion, onSeleccion, onAbrir, abierto, orden, onOrden }: Props) {
  const seleccionables = docs.filter((d) => d.estado !== 'Anulado');
  const todos = seleccionables.length > 0 && seleccionables.every((d) => seleccion.has(d.codigo));
  const alternar = (codigo: string) => {
    const s = new Set(seleccion);
    if (s.has(codigo)) s.delete(codigo);
    else s.add(codigo);
    onSeleccion(s);
  };
  return (
    <div className="relative overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table aria-label="Documentos" className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="w-10 px-3 py-2">
              <input
                type="checkbox"
                aria-label="Seleccionar todos"
                checked={todos}
                onChange={() => onSeleccion(todos ? new Set() : new Set(seleccionables.map((d) => d.codigo)))}
                className="h-4 w-4 accent-blue-700"
              />
            </th>
            {COLUMNAS.map(([col, nombre]) => (
              <th key={col} className="whitespace-nowrap px-3 py-2 font-semibold" aria-sort={orden.columna === col ? (orden.asc ? 'ascending' : 'descending') : 'none'}>
                <button type="button" onClick={() => onOrden({ columna: col, asc: orden.columna === col ? !orden.asc : true })} className="inline-flex items-center gap-1 uppercase hover:text-slate-800">
                  {nombre}
                  <span aria-hidden className="text-slate-400">{orden.columna === col ? (orden.asc ? '▲' : '▼') : ''}</span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {docs.map((d) => {
            const atrasado = estaAtrasado(d, hoy);
            return (
              <tr
                key={d.codigo}
                data-testid="fila-documento"
                data-atrasado={atrasado}
                onClick={() => onAbrir(d)}
                className={clases('cursor-pointer hover:bg-blue-50/50', atrasado && 'bg-red-50', abierto === d.codigo && 'outline-2 -outline-offset-2 outline-blue-500', d.estado === 'Anulado' && 'text-slate-400')}
              >
                <td className="px-3 py-2" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    aria-label={`Seleccionar ${d.codigo}`}
                    checked={seleccion.has(d.codigo)}
                    disabled={d.estado === 'Anulado'}
                    onChange={() => alternar(d.codigo)}
                    className="h-4 w-4 accent-blue-700"
                  />
                </td>
                <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">{d.codigo}</td>
                <td className="min-w-56 px-3 py-2">{d.titulo}</td>
                <td className="px-3 py-2">{d.disciplina}</td>
                <td className="px-3 py-2 text-center font-semibold" data-testid="revision">{d.revision}</td>
                <td className="px-3 py-2"><EstadoBadge estado={d.estado} /></td>
                <td className="whitespace-nowrap px-3 py-2">{d.responsable}</td>
                <td className={clases('whitespace-nowrap px-3 py-2', atrasado && 'font-semibold text-red-700')}>
                  {fechaCorta(d.fechaPrevista)}
                  {atrasado && <span className="sr-only"> (atrasado)</span>}
                </td>
                <td className="whitespace-nowrap px-3 py-2 font-mono text-xs">{d.ultimoTransmittal || '—'}</td>
              </tr>
            );
          })}
          {docs.length === 0 && (
            <tr>
              <td colSpan={9} className="px-3 py-8 text-center text-slate-500">Ningún documento coincide con los filtros.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
