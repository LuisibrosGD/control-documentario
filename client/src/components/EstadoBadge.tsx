import type { Estado } from '../../../shared/tipos';

const COLORES: Record<Estado, string> = {
  'En elaboración': 'bg-slate-100 text-slate-700',
  'En revisión': 'bg-amber-100 text-amber-800',
  Aprobado: 'bg-sky-100 text-sky-800',
  Emitido: 'bg-emerald-100 text-emerald-800',
  Anulado: 'bg-slate-200 text-slate-500 line-through',
};

export function EstadoBadge({ estado }: { estado: Estado }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${COLORES[estado]}`}>{estado}</span>;
}
