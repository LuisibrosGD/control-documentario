import { puedeAdministrar } from '../../server/admin';

test('el dueño en el editor puede administrar', () => {
  expect(puedeAdministrar({ activo: 'dueno@gmail.com', efectivo: 'dueno@gmail.com', triggerIds: [] })).toBe(true);
});

test('un visitante anónimo no puede', () => {
  expect(puedeAdministrar({ activo: '', efectivo: 'dueno@gmail.com', triggerIds: ['t1'] })).toBe(false);
});

test('un disparador real del proyecto puede', () => {
  expect(puedeAdministrar({ activo: '', efectivo: 'dueno@gmail.com', triggerUid: 't1', triggerIds: ['t1', 't2'] })).toBe(true);
});

test('un triggerUid inventado no sirve', () => {
  expect(puedeAdministrar({ activo: '', efectivo: 'dueno@gmail.com', triggerUid: 'falso', triggerIds: ['t1'] })).toBe(false);
});
