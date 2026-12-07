import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExportModal } from './components/ExportModal';
import { GridCanvasStage } from './components/GridCanvasStage';
import {
  InspectorPanel,
  type EraserSettings,
  type PenSettings,
} from './components/InspectorPanel';
import { ToolRail } from './components/ToolRail';
import { TopBar } from './components/TopBar';
import type {
  GridConfig,
  ImageItem,
  NotebookDocument,
  SelectedObject,
  StampSettings,
  Stroke,
  TextItem,
  ToolType,
} from './types/notebook';
import {
  computeCellStatistics,
  createDefaultDocument,
  getPageGeometry,
  normalizeGridConfig,
} from './utils/gridLogic';

const STORAGE_KEY = 'petakgrid-active-doc-v1';
const MAX_HISTORY = 50;

function loadInitialDocument(): NotebookDocument {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as NotebookDocument;
      if (parsed && parsed.grid && typeof parsed.grid.cols === 'number') {
        const normalized = normalizeGridConfig(parsed.grid);
        if (
          normalized.title === 'Buku Petak Digital' ||
          normalized.title === 'WANRIFAL CRAFT'
        ) {
          normalized.title = 'Motif Ulos';
        }
        return { ...parsed, grid: normalized };
      }
    }
  } catch {
    // Ignore corrupt localStorage and start fresh
  }
  return createDefaultDocument('blank');
}

export default function App() {
  const [doc, setDoc] = useState<NotebookDocument>(loadInitialDocument);
  const [past, setPast] = useState<NotebookDocument[]>([]);
  const [future, setFuture] = useState<NotebookDocument[]>([]);

  const [activeTool, setActiveTool] = useState<ToolType>('stamp');
  const [zoom, setZoom] = useState<number>(0.88);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [selectedObject, setSelectedObject] = useState<SelectedObject>(null);

  const [stampSettings, setStampSettings] = useState<StampSettings>({
    symbol: 'X',
    symbolColor: '#dc2626',
    tintColor: '#fecdd3',
    tintOpacity: 0.55,
    symbolScale: 0.72,
    tintOnly: false,
  });
  const [stampToggleMode, setStampToggleMode] = useState<boolean>(true);

  const [penSettings, setPenSettings] = useState<PenSettings>({
    color: '#0f172a',
    width: 3,
    opacity: 1,
  });

  const [highlighterSettings, setHighlighterSettings] = useState<PenSettings>({
    color: '#fde047',
    width: 16,
    opacity: 0.45,
  });

  const [eraserSettings, setEraserSettings] = useState<EraserSettings>({
    target: 'all',
    size: 14,
  });

  const viewportRef = useRef<HTMLDivElement>(null);

  // Persist document to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(doc));
    } catch {
      // Ignore quota errors on large embedded images
    }
  }, [doc]);

  const commitDoc = useCallback(
    (updater: (prev: NotebookDocument) => NotebookDocument, recordHistory = true) => {
      setDoc((prev) => {
        const next = updater(prev);
        if (next === prev) return prev;
        if (recordHistory) {
          setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev]);
          setFuture([]);
        }
        return { ...next, updatedAt: Date.now() };
      });
    },
    []
  );

  const handleUndo = useCallback(() => {
    setPast((prevPast) => {
      if (prevPast.length === 0) return prevPast;
      const previous = prevPast[prevPast.length - 1];
      setFuture((f) => [doc, ...f.slice(0, MAX_HISTORY - 1)]);
      setDoc(previous);
      setSelectedObject(null);
      return prevPast.slice(0, -1);
    });
  }, [doc]);

  const handleRedo = useCallback(() => {
    setFuture((prevFuture) => {
      if (prevFuture.length === 0) return prevFuture;
      const next = prevFuture[0];
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), doc]);
      setDoc(next);
      setSelectedObject(null);
      return prevFuture.slice(1);
    });
  }, [doc]);

  const handleFitZoom = useCallback(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const geo = getPageGeometry(doc.grid);
    const availW = vp.clientWidth - 64;
    const availH = vp.clientHeight - 64;
    const fit = Math.min(availW / geo.pageWidth, availH / geo.pageHeight, 1.3);
    setZoom(Math.max(0.4, +fit.toFixed(2)));
  }, [doc.grid]);

  // Fit initial zoom on first mount
  useEffect(() => {
    handleFitZoom();
  }, []);

  const insertImageFile = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        const src = typeof reader.result === 'string' ? reader.result : '';
        if (!src) return;
        const probe = new Image();
        probe.onload = () => {
          const geo = getPageGeometry(doc.grid);
          const maxW = Math.min(280, geo.gridWidth * 0.65);
          const ratio = probe.naturalWidth > 0 ? probe.naturalHeight / probe.naturalWidth : 1;
          const width = Math.max(80, Math.min(maxW, probe.naturalWidth || 200));
          const height = Math.round(width * ratio);
          const newImg: ImageItem = {
            id: `img-${Date.now()}`,
            x: Math.round((geo.pageWidth - width) / 2),
            y: Math.round(geo.gridY + 40),
            width,
            height,
            src,
            name: file.name || 'Image',
            opacity: 1,
          };
          commitDoc((prev) => ({
            ...prev,
            images: [...prev.images, newImg],
          }));
          setSelectedObject({ kind: 'image', id: newImg.id });
          setActiveTool('select');
        };
        probe.src = src;
      };
      reader.readAsDataURL(file);
    },
    [commitDoc, doc.grid]
  );

  // Keyboard shortcuts & clipboard image paste
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditingInput =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        if (isEditingInput) return;
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        if (isEditingInput) return;
        e.preventDefault();
        handleRedo();
        return;
      }

      if (isEditingInput) return;

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedObject) {
        e.preventDefault();
        if (selectedObject.kind === 'text') {
          commitDoc((prev) => ({
            ...prev,
            texts: prev.texts.filter((t) => t.id !== selectedObject.id),
          }));
        } else {
          commitDoc((prev) => ({
            ...prev,
            images: prev.images.filter((i) => i.id !== selectedObject.id),
          }));
        }
        setSelectedObject(null);
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 's') setActiveTool('stamp');
      else if (key === 'p') setActiveTool('pen');
      else if (key === 'h') setActiveTool('highlighter');
      else if (key === 'l') setActiveTool('line');
      else if (key === 't') setActiveTool('text');
      else if (key === 'v') setActiveTool('select');
      else if (key === 'e') setActiveTool('eraser');
      else if (key === 'm') setActiveTool('pan');
    };

    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            insertImageFile(file);
            break;
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('paste', onPaste);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('paste', onPaste);
    };
  }, [commitDoc, handleRedo, handleUndo, insertImageFile, selectedObject]);

  const stats = useMemo(
    () => computeCellStatistics(doc.cells, doc.grid),
    [doc.cells, doc.grid]
  );

  const selectedText = useMemo(() => {
    if (selectedObject?.kind !== 'text') return null;
    return doc.texts.find((t) => t.id === selectedObject.id) ?? null;
  }, [doc.texts, selectedObject]);

  const selectedImage = useMemo(() => {
    if (selectedObject?.kind !== 'image') return null;
    return doc.images.find((i) => i.id === selectedObject.id) ?? null;
  }, [doc.images, selectedObject]);

  const handleCommitCells = useCallback(
    (nextCells: NotebookDocument['cells']) => {
      commitDoc((prev) => ({ ...prev, cells: nextCells }));
    },
    [commitDoc]
  );

  const handleAddStroke = useCallback(
    (stroke: Stroke) => {
      commitDoc((prev) => ({ ...prev, strokes: [...prev.strokes, stroke] }));
    },
    [commitDoc]
  );

  const handleEraseStrokes = useCallback(
    (remaining: Stroke[]) => {
      commitDoc((prev) => ({ ...prev, strokes: remaining }));
    },
    [commitDoc]
  );

  const handleAddText = useCallback(
    (item: TextItem) => {
      commitDoc((prev) => ({ ...prev, texts: [...prev.texts, item] }));
    },
    [commitDoc]
  );

  const handleUpdateText = useCallback(
    (id: string, patch: Partial<TextItem>) => {
      commitDoc(
        (prev) => ({
          ...prev,
          texts: prev.texts.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        }),
        false
      );
    },
    [commitDoc]
  );

  const handleDeleteText = useCallback(
    (id: string) => {
      commitDoc((prev) => ({
        ...prev,
        texts: prev.texts.filter((t) => t.id !== id),
      }));
      setSelectedObject(null);
    },
    [commitDoc]
  );

  const handleUpdateImage = useCallback(
    (id: string, patch: Partial<ImageItem>) => {
      commitDoc(
        (prev) => ({
          ...prev,
          images: prev.images.map((img) =>
            img.id === id ? { ...img, ...patch } : img
          ),
        }),
        false
      );
    },
    [commitDoc]
  );

  const handleDeleteImage = useCallback(
    (id: string) => {
      commitDoc((prev) => ({
        ...prev,
        images: prev.images.filter((img) => img.id !== id),
      }));
      setSelectedObject(null);
    },
    [commitDoc]
  );

  const handleGridChange = useCallback(
    (nextGrid: GridConfig) => {
      commitDoc((prev) => ({ ...prev, grid: nextGrid }));
    },
    [commitDoc]
  );

  const handleNewBlank = useCallback(() => {
    commitDoc(() => createDefaultDocument('blank'));
    setSelectedObject(null);
  }, [commitDoc]);

  const handleLoadStarter = useCallback(() => {
    commitDoc(() => createDefaultDocument('starter'));
    setSelectedObject(null);
  }, [commitDoc]);

  return (
    <div className="h-screen w-screen flex flex-col bg-slate-100 overflow-hidden">
      <TopBar
        title={doc.grid.title}
        onTitleChange={(title) =>
          commitDoc((prev) => ({ ...prev, grid: { ...prev.grid, title } }), false)
        }
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        zoom={zoom}
        onZoomChange={setZoom}
        onFitZoom={handleFitZoom}
        onNewBlank={handleNewBlank}
        onOpenExport={() => setExportOpen(true)}
        inspectorOpen={inspectorOpen}
        onToggleInspector={() => setInspectorOpen((o) => !o)}
      />

      <div className="flex-1 flex flex-col lg:flex-row min-h-0 relative">
        <ToolRail
          activeTool={activeTool}
          onSelectTool={(tool) => {
            setActiveTool(tool);
            if (tool !== 'select' && tool !== 'text') {
              setSelectedObject(null);
            }
          }}
          onUploadImage={insertImageFile}
        />

        <GridCanvasStage
          doc={doc}
          activeTool={activeTool}
          zoom={zoom}
          stampSettings={stampSettings}
          stampToggleMode={stampToggleMode}
          penSettings={penSettings}
          highlighterSettings={highlighterSettings}
          eraserSettings={eraserSettings}
          selectedObject={selectedObject}
          onSelectObject={setSelectedObject}
          onCommitCells={handleCommitCells}
          onAddStroke={handleAddStroke}
          onEraseStrokes={handleEraseStrokes}
          onAddText={handleAddText}
          onUpdateText={handleUpdateText}
          onUpdateImage={handleUpdateImage}
          onUpdateHeader={(title, subtitle) =>
            commitDoc(
              (prev) => ({
                ...prev,
                grid: { ...prev.grid, title, subtitle },
              }),
              false
            )
          }
          onDropImage={insertImageFile}
          onZoomChange={setZoom}
          onFitZoom={handleFitZoom}
          viewportRef={viewportRef}
        />

        {inspectorOpen && (
          <div
            onClick={() => setInspectorOpen(false)}
            className="lg:hidden fixed inset-0 top-14 bg-slate-900/25 z-20"
            aria-hidden="true"
          />
        )}

        {/* Desktop always-visible Inspector, Mobile slide-over */}
        <div
          className={`${
            inspectorOpen
              ? 'fixed inset-y-14 right-0 z-30 shadow-2xl lg:static lg:shadow-none'
              : 'hidden lg:block'
          } h-[calc(100vh-3.5rem)] lg:h-full`}
        >
          <InspectorPanel
            activeTool={activeTool}
            stampSettings={stampSettings}
            onStampSettingsChange={setStampSettings}
            stampToggleMode={stampToggleMode}
            onStampToggleModeChange={setStampToggleMode}
            penSettings={penSettings}
            onPenSettingsChange={setPenSettings}
            highlighterSettings={highlighterSettings}
            onHighlighterSettingsChange={setHighlighterSettings}
            eraserSettings={eraserSettings}
            onEraserSettingsChange={setEraserSettings}
            grid={doc.grid}
            onGridChange={handleGridChange}
            selectedObject={selectedObject}
            selectedText={selectedText}
            onUpdateText={handleUpdateText}
            onDeleteText={handleDeleteText}
            selectedImage={selectedImage}
            onUpdateImage={handleUpdateImage}
            onDeleteImage={handleDeleteImage}
            stats={stats}
            onClearCells={() =>
              commitDoc((prev) => ({ ...prev, cells: {} }))
            }
            onClearStrokes={() =>
              commitDoc((prev) => ({ ...prev, strokes: [] }))
            }
            onLoadStarter={handleLoadStarter}
          />
        </div>
      </div>

      <ExportModal
        open={exportOpen}
        doc={doc}
        onClose={() => setExportOpen(false)}
        onImportProject={(imported) => {
          commitDoc(() => ({
            ...imported,
            grid: normalizeGridConfig(imported.grid),
          }));
          setSelectedObject(null);
        }}
      />
    </div>
  );
}
