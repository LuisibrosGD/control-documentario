// Punto de entrada de Apps Script. Cada `export function` se vuelve una función
// global (ver scripts/build-server.mjs) y la web app la llama con google.script.run.
import type { Api } from '../shared/api';
import type { DocumentoCambios, DocumentoNuevo, TransmittalInput } from '../shared/tipos';
import { libro, usuario } from './entorno';
import { hoyISO } from './fecha';
import { leerConfig } from './repo/config';
import * as docs from './repo/documentos';
import { enviarAlertasDiariasImpl, restaurarDemoImpl, setupImpl } from './setup';
import { conBloqueo, depsGas } from './transmittal/gas';
import * as transmittal from './transmittal/servicio';

export function doGet(): GoogleAppsScript.HTML.HtmlOutput {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('Control Documentario')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

export function listarDocumentos() {
  return docs.listarDocumentos(libro());
}

export function crearDocumento(d: DocumentoNuevo) {
  return conBloqueo(() => docs.crearDocumento(libro(), d, usuario(), hoyISO()));
}

export function actualizarDocumento(codigo: string, cambios: DocumentoCambios) {
  return conBloqueo(() => docs.actualizarDocumento(libro(), codigo, cambios, hoyISO()));
}

export function nuevaRevision(codigo: string, descripcion: string, aConstruccion: boolean) {
  return conBloqueo(() => docs.nuevaRevision(libro(), codigo, descripcion, aConstruccion, usuario(), hoyISO()));
}

export function listarHistorial(codigo: string) {
  return docs.listarHistorial(libro(), codigo);
}

export function obtenerConfig() {
  return leerConfig(libro());
}

export function emitirTransmittal(input: TransmittalInput) {
  return transmittal.emitirTransmittal(libro(), input, usuario(), hoyISO(), depsGas());
}

export function listarTransmittals() {
  return transmittal.listarTransmittals(libro());
}

export function setup() {
  setupImpl();
}

export function restaurarDemo() {
  conBloqueo(restaurarDemoImpl);
}

export function enviarAlertasDiarias() {
  enviarAlertasDiariasImpl();
}

// TypeScript verifica que las firmas coincidan con la interfaz que usa el cliente.
const _verificacion = {
  listarDocumentos,
  crearDocumento,
  actualizarDocumento,
  nuevaRevision,
  listarHistorial,
  obtenerConfig,
  emitirTransmittal,
  listarTransmittals,
} satisfies Api;
void _verificacion;
