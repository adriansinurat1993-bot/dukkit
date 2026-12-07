import React from 'react';
import {
  Download,
  Redo2,
  SlidersHorizontal,
  Undo2,
  ZoomIn,
  ZoomOut,
  Maximize2,
  FilePlus2,
} from 'lucide-react';

interface TopBarProps {
  title: string;
  onTitleChange: (title: string) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onFitZoom: () => void;
  onNewBlank: () => void;
  onOpenExport: () => void;
  inspectorOpen: boolean;
  onToggleInspector: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  onTitleChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  zoom,
  onZoomChange,
  onFitZoom,
  onNewBlank,
  onOpenExport,
  inspectorOpen,
  onToggleInspector,
}) => {
  return (
    <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-3 sm:px-5 flex items-center justify-between gap-4 z-20">
      {/* Zone 1: Brand wordmark + editable doc title */}
      <div className="flex items-center gap-3 min-w-0">
        <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          PetakGrid
        </span>
        <span className="text-slate-300 hidden sm:inline" aria-hidden="true">
          /
        </span>
        <label htmlFor="doc-title-input" className="sr-only">
          Document Title
        </label>
        <input
          id="doc-title-input"
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Untitled Grid"
          className="hidden sm:block text-sm font-medium text-slate-700 bg-transparent hover:bg-slate-50 focus:bg-slate-50 border border-transparent focus:border-slate-300 rounded-md px-2 py-1 w-44 md:w-56 truncate outline-none transition-colors"
        />
      </div>

      {/* Zone 2: Undo / Redo & Zoom controls */}
      <div className="flex items-center gap-1 sm:gap-2">
        <div className="flex items-center border border-slate-200 rounded-lg bg-slate-50/70 p-0.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="p-1.5 rounded-md text-slate-700 hover:bg-white hover:shadow-xs disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Y)"
            className="p-1.5 rounded-md text-slate-700 hover:bg-white hover:shadow-xs disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>

        <div className="hidden md:flex items-center border border-slate-200 rounded-lg bg-slate-50/70 p-0.5">
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(0.4, +(zoom - 0.15).toFixed(2)))}
            aria-label="Zoom out"
            title="Zoom out"
            className="p-1.5 rounded-md text-slate-700 hover:bg-white transition-colors"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="font-mono-tabular text-xs font-medium text-slate-700 px-2 min-w-[50px] text-center select-none">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(2.2, +(zoom + 0.15).toFixed(2)))}
            aria-label="Zoom in"
            title="Zoom in"
            className="p-1.5 rounded-md text-slate-700 hover:bg-white transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onFitZoom}
            aria-label="Fit page to screen"
            title="Fit page"
            className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-white transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Zone 3: Page actions & Primary Export CTA */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onNewBlank}
          aria-label="New blank page"
          title="New blank page"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-3.5 h-3.5" />
          <span>New Page</span>
        </button>

        <button
          type="button"
          onClick={onToggleInspector}
          aria-label="Toggle properties panel"
          aria-expanded={inspectorOpen}
          className={`lg:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 ${
            inspectorOpen
              ? 'bg-slate-900 text-white border-slate-900'
              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Options</span>
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>
      </div>
    </header>
  );
};
