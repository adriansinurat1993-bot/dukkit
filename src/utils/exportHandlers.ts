import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import type { NotebookDocument } from '../types/notebook';
import { isAndroidWebView, saveBlobWithBridgeOrBrowser } from './androidBridge';
import { renderFullDocumentToCanvas } from './canvasRenderer';
import { buildSheetData, getPageGeometry } from './gridLogic';

function sanitizeFilename(name: string): string {
  const cleaned = (name || 'petak-grid')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'petak-grid';
}

export async function exportAsImage(
  doc: NotebookDocument,
  format: 'png' | 'jpeg' = 'png',
  scale = 2
): Promise<void> {
  const canvas = await renderFullDocumentToCanvas(doc, scale);
  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), mime, 0.95)
  );
  if (!blob) {
    throw new Error('Could not encode canvas image.');
  }
  await saveBlobWithBridgeOrBrowser(blob, `${sanitizeFilename(doc.grid.title)}.${ext}`, mime);
}

export async function exportAsPdf(doc: NotebookDocument, scale = 2): Promise<void> {
  const canvas = await renderFullDocumentToCanvas(doc, scale);
  const imgData = canvas.toDataURL('image/png', 1.0);
  const geo = getPageGeometry(doc.grid);

  const orientation = geo.pageWidth > geo.pageHeight ? 'landscape' : 'portrait';
  const pdf = new jsPDF({
    orientation,
    unit: 'pt',
    format: 'a4',
  });

  const pdfWidth = pdf.internal.pageSize.getWidth();
  const pdfHeight = pdf.internal.pageSize.getHeight();
  const margin = 20;
  const availW = pdfWidth - margin * 2;
  const availH = pdfHeight - margin * 2;

  const ratio = Math.min(availW / geo.pageWidth, availH / geo.pageHeight);
  const renderW = geo.pageWidth * ratio;
  const renderH = geo.pageHeight * ratio;
  const offsetX = (pdfWidth - renderW) / 2;
  const offsetY = (pdfHeight - renderH) / 2;

  pdf.addImage(imgData, 'PNG', offsetX, offsetY, renderW, renderH, undefined, 'FAST');

  const filename = `${sanitizeFilename(doc.grid.title)}.pdf`;
  if (isAndroidWebView()) {
    const pdfBlob = pdf.output('blob');
    await saveBlobWithBridgeOrBrowser(pdfBlob, filename, 'application/pdf');
    return;
  }

  pdf.save(filename);
}

export async function exportAsSheet(
  doc: NotebookDocument,
  format: 'xlsx' | 'csv' = 'xlsx'
): Promise<void> {
  const { matrixRows, tintRows, summaryRows } = buildSheetData(doc);
  const baseName = sanitizeFilename(doc.grid.title);

  if (format === 'csv') {
    const ws = XLSX.utils.aoa_to_sheet(matrixRows);
    const csv = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    await saveBlobWithBridgeOrBrowser(blob, `${baseName}-grid.csv`, 'text/csv');
    return;
  }

  const wb = XLSX.utils.book_new();
  const matrixSheet = XLSX.utils.aoa_to_sheet(matrixRows);
  const tintSheet = XLSX.utils.aoa_to_sheet(tintRows);
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryRows);

  XLSX.utils.book_append_sheet(wb, matrixSheet, 'Grid Matrix');
  XLSX.utils.book_append_sheet(wb, tintSheet, 'Tint Colors');
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary & Notes');

  const filename = `${baseName}-sheet.xlsx`;
  const mime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (isAndroidWebView()) {
    const arrayBuf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
    const blob = new Blob([arrayBuf], { type: mime });
    await saveBlobWithBridgeOrBrowser(blob, filename, mime);
    return;
  }

  XLSX.writeFile(wb, filename);
}

export async function exportAsProjectJson(doc: NotebookDocument): Promise<void> {
  const json = JSON.stringify(doc, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  await saveBlobWithBridgeOrBrowser(
    blob,
    `${sanitizeFilename(doc.grid.title)}.petak.json`,
    'application/json'
  );
}
