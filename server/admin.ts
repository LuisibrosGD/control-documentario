/**
 * La web app es pública y corre como el dueño, así que cualquier visitante puede
 * llamar a una función global con google.script.run. Las tareas de administración
 * solo se permiten al dueño (en el editor) o a un disparador real del proyecto.
 */
export function puedeAdministrar(p: {
  activo: string;
  efectivo: string;
  triggerUid?: unknown;
  triggerIds: string[];
}): boolean {
  if (p.activo && p.activo === p.efectivo) return true;
  return typeof p.triggerUid === 'string' && p.triggerIds.includes(p.triggerUid);
}
