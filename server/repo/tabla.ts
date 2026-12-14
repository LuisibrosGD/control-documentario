import { aFechaISO } from '../fecha';

export interface RangeLike {
  getValues(): unknown[][];
  setValues(v: unknown[][]): RangeLike;
  clearContent(): RangeLike;
}
export interface SheetLike {
  getDataRange(): RangeLike;
  getRange(r: number, c: number, nr: number, nc: number): RangeLike;
  appendRow(row: unknown[]): SheetLike;
  getLastRow(): number;
}
export interface LibroLike {
  getSheetByName(nombre: string): SheetLike | null;
}

export function hoja(libro: LibroLike, nombre: string): SheetLike {
  const h = libro.getSheetByName(nombre);
  if (!h) throw new Error(`Falta la hoja "${nombre}". Ejecute setup().`);
  return h;
}

/**
 * Una hoja con encabezado en la fila 1, leída como objetos. Las columnas se
 * ubican por nombre, así que reordenarlas o agregar otras no rompe nada.
 * Todos los valores se leen como texto; las fechas, como 'YYYY-MM-DD'.
 */
export class Tabla<T extends object> {
  constructor(
    private hojaDatos: SheetLike,
    private camposFecha: (keyof T)[] = [],
  ) {}

  private leer(): { encabezado: string[]; filas: unknown[][] } {
    const [encabezado = [], ...filas] = this.hojaDatos.getDataRange().getValues();
    return { encabezado: encabezado.map((h) => String(h).trim()), filas };
  }

  private aObjeto(encabezado: string[], fila: unknown[]): T {
    const o: Record<string, string> = {};
    encabezado.forEach((h, i) => {
      if (!h) return;
      const v = fila[i];
      o[h] = this.camposFecha.includes(h as keyof T) ? aFechaISO(v) : v == null ? '' : String(v);
    });
    return o as T;
  }

  /**
   * El texto se escribe con apóstrofo inicial para que Sheets lo guarde literal:
   * sin fórmulas inyectadas (=…), sin convertir '1/2' en fecha ni '0' en número.
   * Las fechas van sin apóstrofo para que Sheets las guarde como fecha.
   */
  private aFila(encabezado: string[], obj: T): unknown[] {
    const o = obj as Record<string, unknown>;
    return encabezado.map((h) => {
      const v = o[h] ?? '';
      const esFecha = this.camposFecha.includes(h as keyof T);
      return typeof v === 'string' && v !== '' && !esFecha ? `'${v}` : v;
    });
  }

  todos(): T[] {
    const { encabezado, filas } = this.leer();
    return filas
      .filter((f) => f.some((v) => v !== '' && v != null))
      .map((f) => this.aObjeto(encabezado, f));
  }

  agregar(obj: T): void {
    const { encabezado } = this.leer();
    this.hojaDatos.appendRow(this.aFila(encabezado, obj));
  }

  actualizarDonde(pred: (o: T) => boolean, obj: T): void {
    const { encabezado, filas } = this.leer();
    const i = filas.findIndex((f) => pred(this.aObjeto(encabezado, f)));
    if (i < 0) throw new Error('Registro no encontrado');
    this.hojaDatos.getRange(i + 2, 1, 1, encabezado.length).setValues([this.aFila(encabezado, obj)]);
  }

  reemplazarTodo(objs: T[]): void {
    const { encabezado } = this.leer();
    const ultima = this.hojaDatos.getLastRow();
    if (ultima > 1) this.hojaDatos.getRange(2, 1, ultima - 1, encabezado.length).clearContent();
    if (objs.length) {
      this.hojaDatos
        .getRange(2, 1, objs.length, encabezado.length)
        .setValues(objs.map((o) => this.aFila(encabezado, o)));
    }
  }
}
