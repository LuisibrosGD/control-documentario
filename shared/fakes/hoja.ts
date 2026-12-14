// Implementación en memoria de la parte de SpreadsheetApp que usa el repositorio.
// La usan las pruebas y el backend simulado del cliente.
import type { LibroLike, RangeLike, SheetLike } from '../../server/repo/tabla';

type Conversor = (v: unknown) => unknown;

/** Sheets guarda "'texto" como texto literal, sin el apóstrofo. */
const soloApostrofo: Conversor = (v) => (typeof v === 'string' && v.startsWith("'") ? v.slice(1) : v);

/** Además imita las conversiones automáticas de Sheets al escribir texto. */
const comoSheets: Conversor = (v) => {
  if (typeof v !== 'string') return v;
  if (v.startsWith("'")) return v.slice(1);
  if (v.startsWith('=')) return '#ERROR!';
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(`${v}T00:00:00-05:00`);
  if (/^\d+\/\d+$/.test(v)) return new Date(`2026-${v.replace('/', '-')}T00:00:00-05:00`);
  if (/^[+-]\d/.test(v)) return Number(v.replace(/\s/g, ''));
  return v;
};

class RangoFake implements RangeLike {
  constructor(
    private convertir: Conversor,
    private filas: unknown[][],
    private r: number,
    private c: number,
    private nr: number,
    private nc: number,
  ) {}
  getValues(): unknown[][] {
    return Array.from({ length: this.nr }, (_, i) =>
      Array.from({ length: this.nc }, (_, j) => this.filas[this.r - 1 + i]?.[this.c - 1 + j] ?? ''),
    );
  }
  setValues(v: unknown[][]): RangeLike {
    v.forEach((fila, i) => {
      const destino = (this.filas[this.r - 1 + i] ??= []);
      fila.forEach((valor, j) => (destino[this.c - 1 + j] = this.convertir(valor)));
    });
    return this;
  }
  clearContent(): RangeLike {
    return this.setValues(Array.from({ length: this.nr }, () => Array(this.nc).fill('')));
  }
}

class HojaFake implements SheetLike {
  constructor(
    public filas: unknown[][],
    private convertir: Conversor,
  ) {}
  private ancho(): number {
    return Math.max(0, ...this.filas.map((f) => f.length));
  }
  getDataRange(): RangeLike {
    return new RangoFake(this.convertir, this.filas, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.ancho()));
  }
  getRange(r: number, c: number, nr: number, nc: number): RangeLike {
    return new RangoFake(this.convertir, this.filas, r, c, nr, nc);
  }
  appendRow(row: unknown[]): SheetLike {
    this.filas.splice(this.getLastRow(), 0, row.map(this.convertir));
    return this;
  }
  getLastRow(): number {
    for (let i = this.filas.length - 1; i >= 0; i--) {
      if (this.filas[i].some((v) => v !== '' && v != null)) return i + 1;
    }
    return 0;
  }
}

type LibroFake = LibroLike & { datos(nombre: string): unknown[][] };

export function crearLibroFake(hojas: Record<string, unknown[][]>): LibroFake {
  return libro(hojas, soloApostrofo);
}

/** Como crearLibroFake, pero imita las conversiones automáticas de Sheets (fórmulas, fechas, números). */
export function crearLibroFakeSheets(hojas: Record<string, unknown[][]>): LibroFake {
  return libro(hojas, comoSheets);
}

function libro(hojas: Record<string, unknown[][]>, convertir: Conversor): LibroFake {
  const mapa = new Map(Object.entries(hojas).map(([n, f]) => [n, new HojaFake(f.map((x) => [...x]), convertir)]));
  return {
    getSheetByName: (nombre) => mapa.get(nombre) ?? null,
    datos: (nombre) => {
      const h = mapa.get(nombre);
      if (!h) throw new Error(`Hoja inexistente: ${nombre}`);
      return h.filas.slice(0, h.getLastRow());
    },
  };
}

/** Instala un `Utilities.formatDate` mínimo (solo el patrón yyyy-MM-dd). */
export function instalarUtilitiesFake(): void {
  (globalThis as Record<string, unknown>).Utilities = {
    formatDate(d: Date, zona: string, patron: string) {
      if (patron !== 'yyyy-MM-dd') throw new Error(`Patrón no soportado: ${patron}`);
      return new Intl.DateTimeFormat('en-CA', { timeZone: zona }).format(d);
    },
  };
}
