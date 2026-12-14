import type { Transmittal } from '../../../shared/tipos';
import { fechaCorta } from '../fecha';

export function TransmittalsPage({ transmittals }: { transmittals: Transmittal[] }) {
  if (transmittals.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
        Aún no hay transmittals. Selecciona documentos en la pestaña “Documentos” y usa “Emitir transmittal”.
      </div>
    );
  }
  return (
    <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table aria-label="Transmittals emitidos" className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
          <tr>
            {['Número', 'Fecha', 'Destinatario', 'Documentos', 'Emitido por', 'PDF'].map((h) => (
              <th key={h} className="whitespace-nowrap px-3 py-2 font-semibold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {transmittals.map((t) => (
            <tr key={t.numero}>
              <td className="whitespace-nowrap px-3 py-2 font-mono text-xs font-semibold">{t.numero}</td>
              <td className="whitespace-nowrap px-3 py-2">{fechaCorta(t.fecha)}</td>
              <td className="px-3 py-2">{t.destinatario}</td>
              <td className="min-w-64 px-3 py-2 font-mono text-xs">{t.documentos}</td>
              <td className="px-3 py-2 text-xs">{t.emitidoPor}</td>
              <td className="whitespace-nowrap px-3 py-2">
                {t.pdfUrl.startsWith('http') ? (
                  <a href={t.pdfUrl} target="_blank" rel="noreferrer" className="text-blue-700 underline">Ver PDF</a>
                ) : (
                  <span className="text-xs text-slate-400">PDF (solo en Apps Script)</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
