import { estaAtrasado, venceEnDias } from '../shared/reglas';
import type { Config, Documento, FechaISO } from '../shared/tipos';
import { escaparHtml, tablaHtml } from './html';

export interface AlertaResponsable {
  nombre: string;
  email: string;
  atrasados: Documento[];
  proximos: Documento[];
}

const porFecha = (a: Documento, b: Documento) => (a.fechaPrevista < b.fechaPrevista ? -1 : a.fechaPrevista > b.fechaPrevista ? 1 : 0);

export function construirAlertas(docs: Documento[], cfg: Config, hoy: FechaISO): AlertaResponsable[] {
  return cfg.responsables
    .map((r) => {
      const suyos = docs.filter((d) => d.responsable === r.nombre);
      return {
        nombre: r.nombre,
        email: r.email,
        atrasados: suyos.filter((d) => estaAtrasado(d, hoy)).sort(porFecha),
        proximos: suyos.filter((d) => venceEnDias(d, hoy, cfg.diasAnticipacion)).sort(porFecha),
      };
    })
    .filter((a) => a.atrasados.length || a.proximos.length);
}

function diasEntre(desde: FechaISO, hasta: FechaISO): number {
  return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000);
}

export function htmlAlerta(a: AlertaResponsable, hoy: FechaISO, cfg: Config): string {
  const partes = [
    `<p>Hola ${escaparHtml(a.nombre)}, este es el estado de tus documentos en <b>${escaparHtml(cfg.proyecto)}</b> al ${hoy}.</p>`,
  ];
  if (a.atrasados.length) {
    partes.push(
      `<h3 style="color:#b91c1c;font-family:Arial,sans-serif">Atrasados (${a.atrasados.length})</h3>`,
      tablaHtml(
        ['Código', 'Título', 'Rev.', 'Estado', 'Fecha prevista', 'Días de atraso'],
        a.atrasados.map((d) => [d.codigo, d.titulo, d.revision, d.estado, d.fechaPrevista, String(diasEntre(d.fechaPrevista, hoy))]),
      ),
    );
  }
  if (a.proximos.length) {
    partes.push(
      `<h3 style="font-family:Arial,sans-serif">Vencen en los próximos ${cfg.diasAnticipacion} días (${a.proximos.length})</h3>`,
      tablaHtml(
        ['Código', 'Título', 'Rev.', 'Estado', 'Fecha prevista'],
        a.proximos.map((d) => [d.codigo, d.titulo, d.revision, d.estado, d.fechaPrevista]),
      ),
    );
  }
  return partes.join('\n');
}
