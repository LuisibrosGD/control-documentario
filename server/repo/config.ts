import type { Config, Destinatario, Persona } from '../../shared/tipos';
import { hoja, Tabla, type LibroLike } from './tabla';

export function leerConfig(libro: LibroLike): Config {
  const pares = new Tabla<{ clave: string; valor: string }>(hoja(libro, 'Config')).todos();
  const valor = (k: string) => pares.find((p) => p.clave === k)?.valor ?? '';
  return {
    proyecto: valor('proyecto'),
    cliente: valor('cliente'),
    diasAnticipacion: Number(valor('diasAnticipacion')) || 3,
    responsables: new Tabla<Persona>(hoja(libro, 'Responsables')).todos(),
    destinatarios: new Tabla<Destinatario>(hoja(libro, 'Destinatarios')).todos(),
  };
}
