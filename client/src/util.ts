import type { Disciplina, Documento, TipoDoc } from '../../shared/tipos';

/** Siguiente código libre para una disciplina y tipo: DEM-EST-PL-004. */
export function sugerirCodigo(docs: Documento[], disciplina: Disciplina, tipo: TipoDoc): string {
  const prefijo = docs[0]?.codigo.split('-')[0] ?? 'DEM';
  const base = `${prefijo}-${disciplina}-${tipo}-`;
  const max = docs
    .filter((d) => d.codigo.startsWith(base))
    .reduce((m, d) => Math.max(m, Number(d.codigo.slice(base.length)) || 0), 0);
  return `${base}${String(max + 1).padStart(3, '0')}`;
}

export const clases = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
