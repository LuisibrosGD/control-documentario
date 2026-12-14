import type { FechaISO } from '../shared/tipos';

export const ZONA = 'America/Lima';

function formatear(d: Date): FechaISO {
  if (typeof Utilities !== 'undefined') return Utilities.formatDate(d, ZONA, 'yyyy-MM-dd');
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA }).format(d);
}

/** Normaliza una celda de fecha a 'YYYY-MM-DD' (Lima). Sheets devuelve objetos Date. */
export function aFechaISO(v: unknown): FechaISO | '' {
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? '' : formatear(v);
  if (v == null || v === '') return '';
  return String(v).slice(0, 10);
}

export function hoyISO(): FechaISO {
  return formatear(new Date());
}
