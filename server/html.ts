export function escaparHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

/** Tabla HTML simple para correos (estilos en línea, que es lo que respetan los clientes de correo). */
export function tablaHtml(encabezados: string[], filas: string[][]): string {
  const celda = 'border:1px solid #d1d5db;padding:6px 10px;text-align:left;font-size:13px';
  const th = encabezados.map((h) => `<th style="${celda};background:#f3f4f6">${escaparHtml(h)}</th>`).join('');
  const tr = filas
    .map((f) => `<tr>${f.map((v) => `<td style="${celda}">${escaparHtml(v)}</td>`).join('')}</tr>`)
    .join('');
  return `<table style="border-collapse:collapse;font-family:Arial,sans-serif"><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>`;
}
