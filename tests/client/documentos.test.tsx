// @vitest-environment jsdom
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../client/src/App';
import { __reiniciarMock } from '../../client/src/api/cliente';
import { crearMock } from '../../client/src/api/mock';
import { estaAtrasado } from '../../shared/reglas';
import { hoyLima } from '../../client/src/fecha';

afterEach(__reiniciarMock);

const filas = () => screen.queryAllByTestId('fila-documento');

async function abrir() {
  render(<App />);
  await waitFor(() => expect(filas()).toHaveLength(24));
}

test('muestra el proyecto y el contador de atrasados', async () => {
  await abrir();
  const atrasados = crearMock().listarDocumentos().filter((d) => estaAtrasado(d, hoyLima())).length;
  expect(screen.getByText('Proyecto Demo – Edificio Multifamiliar')).toBeInTheDocument();
  expect(screen.getByTestId('contador-atrasados')).toHaveTextContent(String(atrasados));
});

test('filtra por texto sin tildes y por solo atrasados', async () => {
  const user = userEvent.setup();
  await abrir();
  await user.type(screen.getByLabelText('Buscar'), 'cimentacion');
  expect(filas()).toHaveLength(1);
  expect(filas()[0]).toHaveTextContent('DEM-EST-PL-001');
  await user.clear(screen.getByLabelText('Buscar'));
  await user.click(screen.getByLabelText('Solo atrasados'));
  const esperados = crearMock().listarDocumentos().filter((d) => estaAtrasado(d, hoyLima()));
  expect(filas()).toHaveLength(esperados.length);
  for (const f of filas()) expect(f).toHaveAttribute('data-atrasado', 'true');
});

test('muestra el error del servidor al crear un código duplicado', async () => {
  const user = userEvent.setup();
  await abrir();
  await user.click(screen.getByRole('button', { name: 'Nuevo documento' }));
  const dialogo = screen.getByRole('dialog');
  await user.selectOptions(within(dialogo).getByLabelText('Disciplina'), 'EST');
  await user.selectOptions(within(dialogo).getByLabelText('Tipo'), 'PL');
  const codigo = within(dialogo).getByLabelText('Código');
  await user.clear(codigo);
  await user.type(codigo, 'DEM-EST-PL-001');
  await user.type(within(dialogo).getByLabelText('Título'), 'Duplicado');
  await user.click(within(dialogo).getByRole('button', { name: 'Guardar' }));
  expect(await screen.findByText(/Ya existe el documento DEM-EST-PL-001/)).toBeInTheDocument();
});

test('crea un documento con el código sugerido', async () => {
  const user = userEvent.setup();
  await abrir();
  await user.click(screen.getByRole('button', { name: 'Nuevo documento' }));
  const dialogo = screen.getByRole('dialog');
  await user.selectOptions(within(dialogo).getByLabelText('Disciplina'), 'EST');
  await user.selectOptions(within(dialogo).getByLabelText('Tipo'), 'PL');
  expect(within(dialogo).getByLabelText('Código')).toHaveValue('DEM-EST-PL-004');
  await user.type(within(dialogo).getByLabelText('Título'), 'Vigas de transferencia');
  await user.click(within(dialogo).getByRole('button', { name: 'Guardar' }));
  await waitFor(() => expect(filas()).toHaveLength(25));
  expect(within(screen.getByRole('table', { name: 'Documentos' })).getByText('Vigas de transferencia')).toBeInTheDocument();
  expect(screen.getByRole('complementary', { name: 'Historial DEM-EST-PL-004' })).toBeInTheDocument();
});

test('nueva revisión a construcción y el historial la muestra', async () => {
  const user = userEvent.setup();
  await abrir();
  await user.click(screen.getByLabelText('Seleccionar DEM-ARQ-PL-002'));
  await user.click(screen.getByRole('button', { name: 'Nueva revisión' }));
  const dialogo = screen.getByRole('dialog');
  await user.type(within(dialogo).getByLabelText('Descripción del cambio'), 'Planos finales');
  await user.click(within(dialogo).getByLabelText('Emitir para construcción (pasa a revisión numérica)'));
  await user.click(within(dialogo).getByRole('button', { name: 'Crear revisión' }));
  const fila = await waitFor(() => {
    const f = filas().find((x) => x.textContent?.includes('DEM-ARQ-PL-002'))!;
    expect(within(f).getByTestId('revision')).toHaveTextContent('0');
    return f;
  });
  await user.click(within(fila).getByText('Planta típica – pisos 2 al 8'));
  const panel = await screen.findByRole('complementary', { name: 'Historial DEM-ARQ-PL-002' });
  expect(await within(panel).findByText('Planos finales')).toBeInTheDocument();
});
