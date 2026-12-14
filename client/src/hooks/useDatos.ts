import { useCallback, useEffect, useState } from 'react';
import type { Config, Documento, Transmittal } from '../../../shared/tipos';
import { llamar } from '../api/cliente';

export function useDatos() {
  const [docs, setDocs] = useState<Documento[] | null>(null);
  const [config, setConfig] = useState<Config | null>(null);
  const [transmittals, setTransmittals] = useState<Transmittal[]>([]);
  const [errorCarga, setErrorCarga] = useState('');

  const recargarDocs = useCallback(async () => setDocs(await llamar('listarDocumentos')), []);
  const recargarTransmittals = useCallback(async () => setTransmittals(await llamar('listarTransmittals')), []);

  const cargar = useCallback(async () => {
    setErrorCarga('');
    try {
      const [d, c, t] = await Promise.all([
        llamar('listarDocumentos'),
        llamar('obtenerConfig'),
        llamar('listarTransmittals'),
      ]);
      setDocs(d);
      setConfig(c);
      setTransmittals(t);
    } catch (e) {
      setErrorCarga((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  return { docs, config, transmittals, errorCarga, cargar, recargarDocs, recargarTransmittals };
}
