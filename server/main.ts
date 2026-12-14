export function doGet(): GoogleAppsScript.HTML.HtmlOutput {
  return HtmlService.createHtmlOutputFromFile('index')
    .setTitle('Control Documentario')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
