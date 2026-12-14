// @vitest-environment jsdom
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../client/src/App';
import { __reiniciarMock } from '../../client/src/api/cliente';

afterEach(__reiniciarMock);

const fila = (codigo: string) => screen.getAllByTestId('fila-documento').find((f) => f.textContent?.includes(codigo))!;

test('flujo completo de transmittal', async () => {
  const user = userEvent.setup();
  render(<App />);
  await waitFor(() => expect(screen.getAllByTestId('fila-documento')).toHaveLength(24));
  expect(screen.getByRole('button', { name: 'Emitir transmittal (0)' })).toBeDisabled();
  await user.click(screen.getByLabelText('Seleccionar DEM-ARQ-PL-003'));
  await user.click(screen.getByLabelText('Seleccionar DEM-EST-MC-001'));
  await user.click(screen.getByRole('button', { name: 'Emitir transmittal (2)' }));
  const dialogo = screen.getByRole('dialog');
  expect(within(dialogo).getByText('DEM-ARQ-PL-003')).toBeInTheDocument();
  await user.selectOptions(within(dialogo).getByLabelText('Destinatario'), 'demo+supervision@example.com');
  await user.click(within(dialogo).getByRole('button', { name: 'Generar y enviar' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Transmittal TR-0001 emitido');
  await waitFor(() => expect(fila('DEM-ARQ-PL-003')).toHaveTextContent('Emitido'));
  expect(fila('DEM-EST-MC-001')).toHaveTextContent('Emitido');
  await user.click(screen.getByRole('tab', { name: 'Transmittals' }));
  const tabla = await screen.findByRole('table', { name: 'Transmittals emitidos' });
  expect(within(tabla).getByText('TR-0001')).toBeInTheDocument();
  expect(within(tabla).getByText(/DEM-ARQ-PL-003 rev A/)).toBeInTheDocument();
});

test('documento anulado no se puede seleccionar para transmittal', async () => {
  render(<App />);
  await waitFor(() => expect(screen.getAllByTestId('fila-documento')).toHaveLength(24));
  expect(screen.getByLabelText('Seleccionar DEM-IISS-PL-003')).toBeDisabled();
});
