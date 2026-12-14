import { DISCIPLINAS, ESTADOS, NOMBRE_DISCIPLINA, type Config, type Filtros } from '../../../shared/tipos';
import { estiloCampo } from './Modal';

export function BarraFiltros({ filtros, onChange, config }: { filtros: Filtros; onChange: (f: Filtros) => void; config: Config }) {
  const set = <K extends keyof Filtros>(k: K, v: Filtros[K]) => onChange({ ...filtros, [k]: v });
  return (
    <div className="flex flex-wrap items-end gap-3">
      <label className="min-w-48 flex-1 text-xs font-medium text-slate-600">
        Buscar
        <input type="search" value={filtros.texto} onChange={(e) => set('texto', e.target.value)} placeholder="Código, título o responsable" className={estiloCampo} />
      </label>
      <label className="text-xs font-medium text-slate-600">
        Disciplina
        <select value={filtros.disciplina} onChange={(e) => set('disciplina', e.target.value as Filtros['disciplina'])} className={estiloCampo}>
          <option value="">Todas</option>
          {DISCIPLINAS.map((d) => <option key={d} value={d}>{d} – {NOMBRE_DISCIPLINA[d]}</option>)}
        </select>
      </label>
      <label className="text-xs font-medium text-slate-600">
        Estado
        <select value={filtros.estado} onChange={(e) => set('estado', e.target.value as Filtros['estado'])} className={estiloCampo}>
          <option value="">Todos</option>
          {ESTADOS.map((e) => <option key={e}>{e}</option>)}
        </select>
      </label>
      <label className="text-xs font-medium text-slate-600">
        Responsable
        <select value={filtros.responsable} onChange={(e) => set('responsable', e.target.value)} className={estiloCampo}>
          <option value="">Todos</option>
          {config.responsables.map((r) => <option key={r.nombre}>{r.nombre}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 pb-2 text-sm text-slate-700">
        <input type="checkbox" checked={filtros.soloAtrasados} onChange={(e) => set('soloAtrasados', e.target.checked)} className="h-4 w-4 accent-red-600" />
        Solo atrasados
      </label>
    </div>
  );
}
