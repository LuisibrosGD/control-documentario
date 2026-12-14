import type { FechaISO } from '../../shared/tipos';

export function hoyLima(): FechaISO {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima' }).format(new Date());
}

/** '2026-12-14' → '14/12/2026' */
export function fechaCorta(f: FechaISO): string {
  if (!f) return '—';
  const [a, m, d] = f.split('-');
  return `${d}/${m}/${a}`;
}
