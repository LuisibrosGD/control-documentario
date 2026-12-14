import {
  normalizarCodigo,
  validarDocumentoNuevo,
  siguienteRevision,
  estaAtrasado,
  venceEnDias,
  filtrarDocumentos,
  siguienteNumeroTransmittal,
  sumarDias,
} from '../../shared/reglas';
import { SIN_FILTROS, type Documento, type DocumentoNuevo } from '../../shared/tipos';

const base: DocumentoNuevo = {
  codigo: 'DEM-EST-PL-001',
  titulo: 'Planta de cimentación',
  disciplina: 'EST',
  tipo: 'PL',
  responsable: 'Ana Torres',
  fechaPrevista: '2026-12-20',
  link: '',
};

const doc: Documento = {
  ...base,
  revision: 'A',
  estado: 'En elaboración',
  fechaEmision: '',
  ultimoTransmittal: '',
  actualizado: '2026-12-01',
};

const hoy = '2026-12-14';
const docs: Documento[] = [
  { ...doc, codigo: 'DEM-ARQ-PL-001', disciplina: 'ARQ', titulo: 'Planta típica', fechaPrevista: '2026-12-10' },
  { ...doc, codigo: 'DEM-EST-PL-002', titulo: 'Cimentación', fechaPrevista: '2026-12-30' },
  { ...doc, codigo: 'DEM-IIEE-PL-003', disciplina: 'IIEE', titulo: 'Tableros', fechaPrevista: '2026-12-01', estado: 'Emitido' },
];

describe('normalizarCodigo', () => {
  test('quita espacios y pasa a mayúsculas', () => {
    expect(normalizarCodigo(' dem-est-pl-001 ')).toBe('DEM-EST-PL-001');
  });
});

describe('validarDocumentoNuevo', () => {
  test('acepta un documento correcto', () => {
    expect(validarDocumentoNuevo({ ...base })).toEqual([]);
  });
  test('rechaza código con formato inválido', () => {
    expect(validarDocumentoNuevo({ ...base, codigo: 'DEM-EST-PL-1' })).toContain(
      'Código inválido: use el formato PRY-DIS-TIP-NNN',
    );
  });
  test('rechaza disciplina que no coincide con el código', () => {
    expect(validarDocumentoNuevo({ ...base, codigo: 'DEM-ARQ-PL-001', disciplina: 'EST' })).toContain(
      'La disciplina del código no coincide',
    );
  });
  test('rechaza tipo que no coincide con el código', () => {
    expect(validarDocumentoNuevo({ ...base, codigo: 'DEM-EST-MC-001', tipo: 'PL' })).toContain(
      'El tipo del código no coincide',
    );
  });
  test('rechaza título vacío y fecha inválida', () => {
    const errores = validarDocumentoNuevo({ ...base, titulo: '  ', fechaPrevista: '20/12/2026' });
    expect(errores).toContain('El título es obligatorio');
    expect(errores).toContain('Fecha prevista inválida');
  });
  test('acepta código en minúsculas (se normaliza)', () => {
    expect(validarDocumentoNuevo({ ...base, codigo: ' dem-est-pl-001' })).toEqual([]);
  });
});

describe('siguienteRevision', () => {
  test('letras avanzan', () => expect(siguienteRevision('A', false)).toBe('B'));
  test('letra a construcción pasa a 0', () => expect(siguienteRevision('C', true)).toBe('0'));
  test('números avanzan', () => expect(siguienteRevision('0', false)).toBe('1'));
  test('números de dos dígitos', () => expect(siguienteRevision('9', true)).toBe('10'));
  test('no hay revisión después de Z', () =>
    expect(() => siguienteRevision('Z', false)).toThrow('No hay revisión después de Z'));
});

describe('estaAtrasado', () => {
  test('vencido y no emitido', () =>
    expect(estaAtrasado({ ...doc, fechaPrevista: '2026-12-13', estado: 'En revisión' }, hoy)).toBe(true));
  test('vencido pero emitido', () =>
    expect(estaAtrasado({ ...doc, fechaPrevista: '2026-12-13', estado: 'Emitido' }, hoy)).toBe(false));
  test('vencido pero anulado', () =>
    expect(estaAtrasado({ ...doc, fechaPrevista: '2026-12-13', estado: 'Anulado' }, hoy)).toBe(false));
  test('vence hoy no es atraso', () =>
    expect(estaAtrasado({ ...doc, fechaPrevista: '2026-12-14', estado: 'En revisión' }, hoy)).toBe(false));
});

describe('venceEnDias', () => {
  test('dentro del rango', () => expect(venceEnDias({ ...doc, fechaPrevista: '2026-12-17' }, hoy, 3)).toBe(true));
  test('vence hoy cuenta', () => expect(venceEnDias({ ...doc, fechaPrevista: '2026-12-14' }, hoy, 3)).toBe(true));
  test('fuera del rango', () => expect(venceEnDias({ ...doc, fechaPrevista: '2026-12-18' }, hoy, 3)).toBe(false));
  test('atrasado no cuenta', () => expect(venceEnDias({ ...doc, fechaPrevista: '2026-12-13' }, hoy, 3)).toBe(false));
  test('emitido no cuenta', () =>
    expect(venceEnDias({ ...doc, fechaPrevista: '2026-12-15', estado: 'Emitido' }, hoy, 3)).toBe(false));
});

describe('filtrarDocumentos', () => {
  const codigos = (f: Partial<typeof SIN_FILTROS>) =>
    filtrarDocumentos(docs, { ...SIN_FILTROS, ...f }, hoy).map((d) => d.codigo);
  test('texto sin tildes ni mayúsculas', () => expect(codigos({ texto: 'cimentacion' })).toEqual(['DEM-EST-PL-002']));
  test('texto busca en código', () => expect(codigos({ texto: 'iiee' })).toEqual(['DEM-IIEE-PL-003']));
  test('por disciplina', () => expect(codigos({ disciplina: 'ARQ' })).toEqual(['DEM-ARQ-PL-001']));
  test('por estado', () => expect(codigos({ estado: 'Emitido' })).toEqual(['DEM-IIEE-PL-003']));
  test('solo atrasados', () => expect(codigos({ soloAtrasados: true })).toEqual(['DEM-ARQ-PL-001']));
  test('sin filtros devuelve todo', () => expect(codigos({})).toHaveLength(3));
});

describe('siguienteNumeroTransmittal', () => {
  test('primero', () => expect(siguienteNumeroTransmittal([])).toBe('TR-0001'));
  test('máximo + 1', () => expect(siguienteNumeroTransmittal(['TR-0001', 'TR-0009'])).toBe('TR-0010'));
});

describe('sumarDias', () => {
  test('cruza de año', () => expect(sumarDias('2026-12-30', 3)).toBe('2027-01-02'));
  test('resta días', () => expect(sumarDias('2026-03-01', -1)).toBe('2026-02-28'));
});
