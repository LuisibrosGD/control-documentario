import type { LibroLike } from './repo/tabla';

export function libro(): LibroLike {
  const id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (!id) throw new Error('La aplicación no está configurada. Ejecute setup().');
  return SpreadsheetApp.openById(id) as unknown as LibroLike;
}

/** Email de quien usa la app; vacío para visitantes anónimos de la demo. */
export function usuario(): string {
  return Session.getActiveUser().getEmail() || 'Visitante demo';
}
