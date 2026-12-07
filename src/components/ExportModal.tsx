import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  FileImage,
  FileJson,
  FileSpreadsheet,
  FileText,
  Upload,
  X,
} from 'lucide-react';
import type { NotebookDocument } from '../types/notebook';
import { renderFullDocumentToCanvas } from '../utils/canvasRenderer';
import {
  exportAsImage,
  exportAsPdf,
  exportAsProjectJson,
  exportAsSheet,
} from '../utils/exportHandlers';
import { computeCellStatistics } from '../utils/gridLogic';

interface ExportModalProps {
  open: boolean;
  doc: NotebookDocument;
  onClose: () => void;
  onImportProject: (doc: NotebookDocument) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  open,
  doc,
  onClose,
  onImportProject,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [completedAction, setCompletedAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setCompletedAction(null);
    setErrorMsg(null);
    renderFullDocumentToCanvas(doc, 1)
      .then((canvas) => {
        if (!cancelled) {
          setPreviewUrl(canvas.toDataURL('image/png'));
        }
      })
      .catch(() => {
        if (!cancelled) setPreviewUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [open, doc]);

  if (!open) return null;

  const stats = computeCellStatistics(doc.cells, doc.grid);

  const runExport = async (key: string, fn: () => Promise<void> | void) => {
    try {
      setBusyAction(key);
      setErrorMsg(null);
      await fn();
      setCompletedAction(key);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setBusyAction(null);
    }
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as NotebookDocument;
      if (!parsed.grid || typeof parsed.grid.cols !== 'number') {
        throw new Error('Invalid PetakGrid project file.');
      }
      onImportProject(parsed);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to import project');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2
              id="export-modal-title"
              className="font-display text-base font-bold text-slate-900"
            >
              Export Project
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Download as high-resolution image, printable PDF, or structured spreadsheet.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Preview Column */}
          <div className="md:col-span-5 flex flex-col gap-3">
            <div className="bg-slate-100 border border-slate-200 rounded-lg p-3 flex items-center justify-center min-h-[220px]">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Canvas export preview"
                  className="max-h-60 w-auto shadow-sm border border-slate-200 bg-white"
                />
              ) : (
                <span className="text-xs text-slate-400">Generating preview...</span>
              )}
            </div>

            <div className="text-xs text-slate-600 space-y-1 font-mono-tabular">
              <div className="flex justify-between">
                <span>Grid</span>
                <span className="font-semibold text-slate-900">
                  {doc.grid.cols} × {doc.grid.rows}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Stamped Cells</span>
                <span className="font-semibold text-slate-900">
                  {stats.totalStamped}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Drawings &amp; Notes</span>
                <span className="font-semibold text-slate-900">
                  {doc.strokes.length} · {doc.texts.length} txt · {doc.images.length} img
                </span>
              </div>
            </div>
          </div>

          {/* Export Options Column */}
          <div className="md:col-span-7 space-y-3">
            {errorMsg && (
              <div className="px-3 py-2 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg">
                {errorMsg}
              </div>
            )}

            {/* Image Export */}
            <div className="border border-slate-200 rounded-lg p-3.5 space-y-2.5">
              <div className="flex items-center gap-2">
                <FileImage className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-semibold text-slate-900">Image</h3>
              </div>
              <p className="text-xs text-slate-500">
                Crisp 2× resolution composite with grid, X-O stamps, tints, drawings, text, and images.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => runExport('png', () => exportAsImage(doc, 'png', 2))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors cursor-pointer disabled:opacity-50"
                >
                  {completedAction === 'png' && <Check className="w-3.5 h-3.5" />}
                  <span>Download PNG</span>
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => runExport('jpg', () => exportAsImage(doc, 'jpeg', 2))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer disabled:opacity-50"
                >
                  {completedAction === 'jpg' && <Check className="w-3.5 h-3.5" />}
                  <span>Download JPG</span>
                </button>
              </div>
            </div>

            {/* PDF Export */}
            <div className="border border-slate-200 rounded-lg p-3.5 space-y-2.5">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-rose-600" />
                <h3 className="text-sm font-semibold text-slate-900">PDF Document</h3>
              </div>
              <p className="text-xs text-slate-500">
                Print-ready A4 PDF scaled cleanly to fit your full grid notebook page.
              </p>
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => runExport('pdf', () => exportAsPdf(doc, 2))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-md transition-colors cursor-pointer disabled:opacity-50"
              >
                {completedAction === 'pdf' && <Check className="w-3.5 h-3.5" />}
                <span>Download PDF</span>
              </button>
            </div>

            {/* Sheet Export */}
            <div className="border border-slate-200 rounded-lg p-3.5 space-y-2.5">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-semibold text-slate-900">Spreadsheet (Sheet)</h3>
              </div>
              <p className="text-xs text-slate-500">
                Exports the grid matrix (X, O, *), cell tint hex codes, symbol counts, and text notes.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => runExport('xlsx', () => exportAsSheet(doc, 'xlsx'))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md transition-colors cursor-pointer disabled:opacity-50"
                >
                  {completedAction === 'xlsx' && <Check className="w-3.5 h-3.5" />}
                  <span>Download Excel (.xlsx)</span>
                </button>
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => runExport('csv', () => exportAsSheet(doc, 'csv'))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors cursor-pointer disabled:opacity-50"
                >
                  {completedAction === 'csv' && <Check className="w-3.5 h-3.5" />}
                  <span>Download CSV</span>
                </button>
              </div>
            </div>

            {/* Project Backup / Load */}
            <div className="pt-1 flex flex-wrap items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={() => runExport('json', () => exportAsProjectJson(doc))}
                className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
              >
                <FileJson className="w-3.5 h-3.5" />
                <span>Save Project (.json)</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportJson}
                className="hidden"
                aria-label="Import project JSON file"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 text-indigo-600 hover:text-indigo-800 font-medium cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Open Project (.json)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
