import { useMemo, useState } from 'react';
import { filtrarDocumentos } from '../../../shared/reglas';
import { SIN_FILTROS, type Config, type Documento, type Filtros, type Transmittal } from '../../../shared/tipos';
import type { AvisoDatos } from '../components/Aviso';
import { BarraFiltros } from '../components/BarraFiltros';
import { DialogoRevision } from '../components/DialogoRevision';
import { DialogoTransmittal } from '../components/DialogoTransmittal';
import { FormDocumento } from '../components/FormDocumento';
import { botonPrimario, botonSecundario } from '../components/Modal';
import { PanelHistorial } from '../components/PanelHistorial';
import { ordenar, TablaDocumentos, type Orden } from '../components/TablaDocumentos';
import { hoyLima } from '../fecha';

type Dialogo = { tipo: 'nuevo' } | { tipo: 'editar'; doc: Documento } | { tipo: 'revision'; doc: Documento } | { tipo: 'transmittal' } | null;

interface Props {
  docs: Documento[];
  config: Config;
  onCambio: () => Promise<void>;
  onTransmittal: (t: Transmittal) => Promise<void>;
  avisar: (a: AvisoDatos) => void;
}

export function DocumentosPage({ docs, config, onCambio, onTransmittal, avisar }: Props) {
  const hoy = hoyLima();
  const [filtros, setFiltros] = useState<Filtros>(SIN_FILTROS);
  const [orden, setOrden] = useState<Orden>({ columna: 'codigo', asc: true });
  const [seleccion, setSeleccion] = useState<Set<string>>(new Set());
  const [abiertoCodigo, setAbiertoCodigo] = useState<string>();
  const [dialogo, setDialogo] = useState<Dialogo>(null);

  const visibles = useMemo(() => ordenar(filtrarDocumentos(docs, filtros, hoy), orden), [docs, filtros, hoy, orden]);
  const seleccionados = docs.filter((d) => seleccion.has(d.codigo));
  const unico = seleccionados.length === 1 ? seleccionados[0] : undefined;
  const abierto = docs.find((d) => d.codigo === abiertoCodigo);

  const tras = async (texto: string, codigo?: string) => {
    setDialogo(null);
    await onCambio();
    if (codigo) setAbiertoCodigo(codigo);
    avisar({ tipo: 'ok', texto });
  };

  return (
    <div className="space-y-4">
      <BarraFiltros filtros={filtros} onChange={setFiltros} config={config} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setDialogo({ tipo: 'nuevo' })} className={botonPrimario}>Nuevo documento</button>
        <button type="button" disabled={!unico} onClick={() => unico && setDialogo({ tipo: 'editar', doc: unico })} className={botonSecundario}>Editar</button>
        <button type="button" disabled={!unico || unico.estado === 'Anulado'} onClick={() => unico && setDialogo({ tipo: 'revision', doc: unico })} className={botonSecundario}>Nueva revisión</button>
        <button type="button" disabled={seleccionados.length === 0} onClick={() => setDialogo({ tipo: 'transmittal' })} className={botonSecundario}>
          Emitir transmittal ({seleccionados.length})
        </button>
        <span className="ml-auto text-sm text-slate-500">{visibles.length} de {docs.length} documentos</span>
      </div>
      <div className={abierto ? 'grid gap-4 lg:grid-cols-[1fr_20rem]' : ''}>
        <TablaDocumentos
          docs={visibles}
          hoy={hoy}
          seleccion={seleccion}
          onSeleccion={setSeleccion}
          onAbrir={(d) => setAbiertoCodigo(d.codigo)}
          abierto={abiertoCodigo}
          orden={orden}
          onOrden={setOrden}
        />
        {abierto && (
          <PanelHistorial
            doc={abierto}
            onEditar={() => setDialogo({ tipo: 'editar', doc: abierto })}
            onRevision={() => setDialogo({ tipo: 'revision', doc: abierto })}
            onCerrar={() => setAbiertoCodigo(undefined)}
          />
        )}
      </div>

      {(dialogo?.tipo === 'nuevo' || dialogo?.tipo === 'editar') && (
        <FormDocumento
          docs={docs}
          config={config}
          editar={dialogo.tipo === 'editar' ? dialogo.doc : undefined}
          onCerrar={() => setDialogo(null)}
          onGuardado={(d) => void tras(dialogo.tipo === 'nuevo' ? `Documento ${d.codigo} creado` : `Documento ${d.codigo} actualizado`, d.codigo)}
        />
      )}
      {dialogo?.tipo === 'revision' && (
        <DialogoRevision
          doc={dialogo.doc}
          onCerrar={() => setDialogo(null)}
          onHecho={(d) => void tras(`${d.codigo} pasó a revisión ${d.revision}`, d.codigo)}
        />
      )}
      {dialogo?.tipo === 'transmittal' && (
        <DialogoTransmittal
          docs={seleccionados}
          config={config}
          onCerrar={() => setDialogo(null)}
          onEmitido={(t) => {
            setDialogo(null);
            setSeleccion(new Set());
            void onTransmittal(t);
          }}
        />
      )}
    </div>
  );
}
