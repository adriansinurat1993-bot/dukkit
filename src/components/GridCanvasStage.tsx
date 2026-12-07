import React, { useEffect, useRef, useState } from 'react';
import type {
  ImageItem,
  NotebookDocument,
  Point,
  SelectedObject,
  StampSettings,
  Stroke,
  TextItem,
  ToolType,
} from '../types/notebook';
import {
  drawGridAndCells,
  drawSmoothStroke,
  resolveFontFamily,
} from '../utils/canvasRenderer';
import {
  applyStampToCells,
  getPageGeometry,
  hexToRgba,
  hitTestStroke,
  pointToCell,
} from '../utils/gridLogic';
import type { EraserSettings, PenSettings } from './InspectorPanel';

interface GridCanvasStageProps {
  doc: NotebookDocument;
  activeTool: ToolType;
  zoom: number;
  stampSettings: StampSettings;
  stampToggleMode: boolean;
  penSettings: PenSettings;
  highlighterSettings: PenSettings;
  eraserSettings: EraserSettings;
  selectedObject: SelectedObject;
  onSelectObject: (obj: SelectedObject) => void;
  onCommitCells: (nextCells: NotebookDocument['cells']) => void;
  onAddStroke: (stroke: Stroke) => void;
  onEraseStrokes: (remaining: Stroke[]) => void;
  onAddText: (item: TextItem) => void;
  onUpdateText: (id: string, patch: Partial<TextItem>) => void;
  onUpdateImage: (id: string, patch: Partial<ImageItem>) => void;
  onUpdateHeader: (title: string, subtitle: string) => void;
  onDropImage: (file: File) => void;
  onZoomChange: (zoom: number) => void;
  onFitZoom: () => void;
  viewportRef: React.RefObject<HTMLDivElement | null>;
}

export const GridCanvasStage: React.FC<GridCanvasStageProps> = ({
  doc,
  activeTool,
  zoom,
  stampSettings,
  stampToggleMode,
  penSettings,
  highlighterSettings,
  eraserSettings,
  selectedObject,
  onSelectObject,
  onCommitCells,
  onAddStroke,
  onEraseStrokes,
  onAddText,
  onUpdateText,
  onUpdateImage,
  onUpdateHeader,
  onDropImage,
  onZoomChange,
  onFitZoom,
  viewportRef,
}) => {
  const geo = getPageGeometry(doc.grid);
  const baseCanvasRef = useRef<HTMLCanvasElement>(null);
  const strokeCanvasRef = useRef<HTMLCanvasElement>(null);

  const [hoverCell, setHoverCell] = useState<{ row: number; col: number } | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [editingHeader, setEditingHeader] = useState(false);

  // Mutable interaction refs for smooth 60fps drawing without React churn
  const isDrawingRef = useRef(false);
  const activeStrokeRef = useRef<Stroke | null>(null);
  const lastStampedKeyRef = useRef<string | null>(null);
  const pendingCellsRef = useRef(doc.cells);
  const cellsDirtyRef = useRef(false);
  const pendingStrokesRef = useRef(doc.strokes);
  const strokesErasedRef = useRef(false);

  // Drag/resize state for objects and panning
  const dragObjRef = useRef<{
    kind: 'text' | 'image';
    id: string;
    mode: 'move' | 'resize';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const panStateRef = useRef<{
    startClientX: number;
    startClientY: number;
    origScrollLeft: number;
    origScrollTop: number;
  } | null>(null);

  const [spacePressed, setSpacePressed] = useState(false);

  useEffect(() => {
    pendingCellsRef.current = doc.cells;
  }, [doc.cells]);

  useEffect(() => {
    pendingStrokesRef.current = doc.strokes;
  }, [doc.strokes]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        setSpacePressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePressed(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Render base grid + cells
  useEffect(() => {
    const canvas = baseCanvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(geo.pageWidth * dpr);
    canvas.height = Math.round(geo.pageHeight * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawGridAndCells(ctx, doc, geo, activeTool === 'stamp' ? hoverCell : null);
    ctx.restore();
  }, [doc, geo, hoverCell, activeTool]);

  // Render strokes layer
  const redrawStrokeLayer = () => {
    const canvas = strokeCanvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    if (
      canvas.width !== Math.round(geo.pageWidth * dpr) ||
      canvas.height !== Math.round(geo.pageHeight * dpr)
    ) {
      canvas.width = Math.round(geo.pageWidth * dpr);
      canvas.height = Math.round(geo.pageHeight * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, geo.pageWidth, geo.pageHeight);
    for (const s of pendingStrokesRef.current) {
      drawSmoothStroke(ctx, s);
    }
    if (activeStrokeRef.current) {
      drawSmoothStroke(ctx, activeStrokeRef.current);
    }
    ctx.restore();
  };

  useEffect(() => {
    redrawStrokeLayer();
  }, [doc.strokes, geo.pageWidth, geo.pageHeight]);

  const toPagePoint = (clientX: number, clientY: number): Point => {
    const canvas = strokeCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / zoom,
      y: (clientY - rect.top) / zoom,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // Panning with middle click, hand tool, or Space
    if (activeTool === 'pan' || spacePressed || e.button === 1) {
      const vp = viewportRef.current;
      if (vp) {
        panStateRef.current = {
          startClientX: e.clientX,
          startClientY: e.clientY,
          origScrollLeft: vp.scrollLeft,
          origScrollTop: vp.scrollTop,
        };
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    const pt = toPagePoint(e.clientX, e.clientY);

    if (activeTool === 'select') {
      onSelectObject(null);
      setEditingTextId(null);
      return;
    }

    if (activeTool === 'text') {
      const newText: TextItem = {
        id: `txt-${Date.now()}`,
        x: Math.max(16, Math.min(geo.pageWidth - 180, pt.x - 10)),
        y: Math.max(16, Math.min(geo.pageHeight - 60, pt.y - 16)),
        width: 190,
        height: 58,
        text: 'Catatan baru...',
        fontSize: 15,
        fontFamily: 'sans',
        color: '#0f172a',
        bgColor: '#fef3c7',
        bgOpacity: 0.75,
        bold: false,
        italic: false,
        align: 'left',
      };
      onAddText(newText);
      onSelectObject({ kind: 'text', id: newText.id });
      setEditingTextId(newText.id);
      return;
    }

    if (activeTool === 'stamp') {
      e.currentTarget.setPointerCapture(e.pointerId);
      isDrawingRef.current = true;
      lastStampedKeyRef.current = null;
      cellsDirtyRef.current = false;
      pendingCellsRef.current = doc.cells;

      const cell = pointToCell(pt.x, pt.y, doc.grid);
      if (cell) {
        const key = `${cell.row},${cell.col}`;
        lastStampedKeyRef.current = key;
        const mode = e.button === 2 ? 'clear' : stampToggleMode ? 'toggle' : 'set';
        const next = applyStampToCells(
          pendingCellsRef.current,
          cell.row,
          cell.col,
          stampSettings,
          mode
        );
        if (next !== pendingCellsRef.current) {
          pendingCellsRef.current = next;
          cellsDirtyRef.current = true;
          onCommitCells(next);
        }
      }
      return;
    }

    if (activeTool === 'pen' || activeTool === 'highlighter' || activeTool === 'line') {
      e.currentTarget.setPointerCapture(e.pointerId);
      isDrawingRef.current = true;
      const cfg = activeTool === 'highlighter' ? highlighterSettings : penSettings;
      activeStrokeRef.current = {
        id: `stk-${Date.now()}`,
        tool: activeTool,
        color: cfg.color,
        width: cfg.width,
        opacity: cfg.opacity,
        points: [pt],
      };
      redrawStrokeLayer();
      return;
    }

    if (activeTool === 'eraser') {
      e.currentTarget.setPointerCapture(e.pointerId);
      isDrawingRef.current = true;
      strokesErasedRef.current = false;
      pendingStrokesRef.current = doc.strokes;
      pendingCellsRef.current = doc.cells;
      cellsDirtyRef.current = false;
      performEraseAt(pt);
    }
  };

  const performEraseAt = (pt: Point) => {
    if (eraserSettings.target === 'all' || eraserSettings.target === 'strokes') {
      const beforeLen = pendingStrokesRef.current.length;
      const filtered = pendingStrokesRef.current.filter(
        (s) => !hitTestStroke(s, pt.x, pt.y, eraserSettings.size)
      );
      if (filtered.length !== beforeLen) {
        pendingStrokesRef.current = filtered;
        strokesErasedRef.current = true;
        redrawStrokeLayer();
      }
    }

    if (eraserSettings.target === 'all' || eraserSettings.target === 'cells') {
      const cell = pointToCell(pt.x, pt.y, doc.grid);
      if (cell) {
        const next = applyStampToCells(
          pendingCellsRef.current,
          cell.row,
          cell.col,
          stampSettings,
          'clear'
        );
        if (next !== pendingCellsRef.current) {
          pendingCellsRef.current = next;
          cellsDirtyRef.current = true;
          onCommitCells(next);
        }
      }
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (panStateRef.current) {
      const vp = viewportRef.current;
      if (vp) {
        vp.scrollLeft =
          panStateRef.current.origScrollLeft - (e.clientX - panStateRef.current.startClientX);
        vp.scrollTop =
          panStateRef.current.origScrollTop - (e.clientY - panStateRef.current.startClientY);
      }
      return;
    }

    const pt = toPagePoint(e.clientX, e.clientY);

    if (activeTool === 'stamp') {
      const cell = pointToCell(pt.x, pt.y, doc.grid);
      setHoverCell(cell);
      if (isDrawingRef.current && cell) {
        const key = `${cell.row},${cell.col}`;
        if (lastStampedKeyRef.current !== key) {
          lastStampedKeyRef.current = key;
          const mode = (e.buttons & 2) === 2 ? 'clear' : 'set';
          const next = applyStampToCells(
            pendingCellsRef.current,
            cell.row,
            cell.col,
            stampSettings,
            mode
          );
          if (next !== pendingCellsRef.current) {
            pendingCellsRef.current = next;
            cellsDirtyRef.current = true;
            onCommitCells(next);
          }
        }
      }
      return;
    }

    if (!isDrawingRef.current) return;

    if (
      (activeTool === 'pen' || activeTool === 'highlighter' || activeTool === 'line') &&
      activeStrokeRef.current
    ) {
      if (activeTool === 'line') {
        activeStrokeRef.current.points = [activeStrokeRef.current.points[0], pt];
      } else {
        const pts = activeStrokeRef.current.points;
        const prev = pts[pts.length - 1];
        if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 1.5) {
          pts.push(pt);
        }
      }
      redrawStrokeLayer();
      return;
    }

    if (activeTool === 'eraser') {
      performEraseAt(pt);
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (panStateRef.current) {
      panStateRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      return;
    }

    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastStampedKeyRef.current = null;

    if (activeStrokeRef.current) {
      const finished = activeStrokeRef.current;
      activeStrokeRef.current = null;
      onAddStroke(finished);
    }

    if (strokesErasedRef.current) {
      strokesErasedRef.current = false;
      onEraseStrokes(pendingStrokesRef.current);
    }

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  // Drag/Resize handlers for Text & Image objects
  const handleObjectPointerDown = (
    e: React.PointerEvent,
    kind: 'text' | 'image',
    id: string,
    mode: 'move' | 'resize',
    origX: number,
    origY: number,
    origW: number,
    origH: number
  ) => {
    e.stopPropagation();
    onSelectObject({ kind, id });
    const pt = toPagePoint(e.clientX, e.clientY);
    dragObjRef.current = {
      kind,
      id,
      mode,
      startX: pt.x,
      startY: pt.y,
      origX,
      origY,
      origW,
      origH,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handleObjectPointerMove = (e: React.PointerEvent) => {
    const drag = dragObjRef.current;
    if (!drag) return;
    const pt = toPagePoint(e.clientX, e.clientY);
    const dx = pt.x - drag.startX;
    const dy = pt.y - drag.startY;

    if (drag.mode === 'move') {
      const nextX = Math.max(0, Math.min(geo.pageWidth - drag.origW, drag.origX + dx));
      const nextY = Math.max(0, Math.min(geo.pageHeight - drag.origH, drag.origY + dy));
      if (drag.kind === 'text') {
        onUpdateText(drag.id, { x: nextX, y: nextY });
      } else {
        onUpdateImage(drag.id, { x: nextX, y: nextY });
      }
    } else {
      const nextW = Math.max(48, drag.origW + dx);
      const nextH = Math.max(32, drag.origH + dy);
      if (drag.kind === 'text') {
        onUpdateText(drag.id, { width: nextW, height: nextH });
      } else {
        onUpdateImage(drag.id, { width: nextW, height: nextH });
      }
    }
  };

  const handleObjectPointerUp = (e: React.PointerEvent) => {
    if (dragObjRef.current) {
      dragObjRef.current = null;
      if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      }
    }
  };

  const cursorClass =
    activeTool === 'pan' || spacePressed
      ? 'cursor-grab active:cursor-grabbing'
      : activeTool === 'select'
      ? 'cursor-default'
      : activeTool === 'text'
      ? 'cursor-text'
      : 'cursor-crosshair';

  const objectsInteractive = activeTool === 'select' || activeTool === 'text';

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      onDropImage(file);
    }
  };

  return (
    <div
      ref={viewportRef}
      onDragOver={(e) => e.preventDefault()}
      onDrop={handleDrop}
      className="flex-1 overflow-auto desk-backdrop p-3 sm:p-8 flex justify-center items-start relative"
    >
      {/* Mobile compact zoom controls */}
      <div className="md:hidden fixed bottom-3 right-3 z-20 flex items-center gap-0.5 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-lg shadow-md p-0.5">
        <button
          type="button"
          onClick={() => onZoomChange(Math.max(0.35, +(zoom - 0.1).toFixed(2)))}
          aria-label="Mobile zoom out"
          className="px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded"
        >
          -
        </button>
        <button
          type="button"
          onClick={onFitZoom}
          aria-label="Mobile fit page"
          className="px-1.5 py-1 text-[11px] font-mono-tabular font-medium text-slate-700 hover:bg-slate-100 rounded"
        >
          {Math.round(zoom * 100)}%
        </button>
        <button
          type="button"
          onClick={() => onZoomChange(Math.min(2.0, +(zoom + 0.1).toFixed(2)))}
          aria-label="Mobile zoom in"
          className="px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded"
        >
          +
        </button>
      </div>
      {/* Scaled layout wrapper so scrollbars accurately match zoomed page */}
      <div
        style={{
          width: Math.round(geo.pageWidth * zoom),
          height: Math.round(geo.pageHeight * zoom),
        }}
        className="relative shrink-0 shadow-lg ring-1 ring-slate-900/10 bg-white rounded-[2px]"
      >
        <div
          data-testid="notebook-page"
          style={{
            width: geo.pageWidth,
            height: geo.pageHeight,
            transform: `scale(${zoom})`,
            transformOrigin: 'top left',
          }}
          className="relative overflow-hidden select-none"
        >
          {/* Layer 1: Base Grid, Cell Tints & Symbols */}
          <canvas
            ref={baseCanvasRef}
            style={{ width: geo.pageWidth, height: geo.pageHeight }}
            className="absolute inset-0 pointer-events-none"
          />

          {/* Editable Page Header above the grid */}
          {doc.grid.showHeader && (
            <div
              style={{
                top: geo.marginTop,
                left: geo.marginX,
                right: geo.marginX,
                height: geo.headerHeight,
              }}
              onDoubleClick={() => setEditingHeader(true)}
              className="absolute flex flex-col items-center justify-center text-center z-20"
            >
              {editingHeader ? (
                <div className="flex flex-col items-center gap-1 w-full max-w-md bg-white/95 p-1.5 rounded-md border border-indigo-300 shadow-xs">
                  <input
                    type="text"
                    value={doc.grid.subtitle}
                    onChange={(e) =>
                      onUpdateHeader(doc.grid.title, e.target.value)
                    }
                    placeholder="Subtitle"
                    className="text-xs font-semibold text-slate-600 text-center w-full outline-none bg-transparent"
                  />
                  <input
                    type="text"
                    value={doc.grid.title}
                    onChange={(e) =>
                      onUpdateHeader(e.target.value, doc.grid.subtitle)
                    }
                    onBlur={() => setEditingHeader(false)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') setEditingHeader(false);
                    }}
                    autoFocus
                    className="text-xl font-bold text-slate-900 text-center w-full outline-none bg-transparent"
                    style={{ fontFamily: '"Lora", Georgia, serif' }}
                  />
                </div>
              ) : (
                <div
                  title="Double-click to edit page title"
                  className="pointer-events-auto cursor-text px-3 py-1 rounded hover:bg-slate-900/5 transition-colors"
                >
                  {doc.grid.subtitle && (
                    <div className="text-xs font-semibold text-slate-600 leading-tight">
                      {doc.grid.subtitle}
                    </div>
                  )}
                  <h1
                    className="text-[26px] font-bold text-slate-900 leading-tight"
                    style={{ fontFamily: '"Lora", Georgia, serif' }}
                  >
                    {doc.grid.title || 'Motif Ulos'}
                  </h1>
                </div>
              )}
            </div>
          )}

          {/* Layer 2: Uploaded Images (can be annotated over with Pen/Highlighter) */}
          {doc.images.map((img) => {
            const isSelected =
              selectedObject?.kind === 'image' && selectedObject.id === img.id;
            return (
              <div
                key={img.id}
                style={{
                  left: img.x,
                  top: img.y,
                  width: img.width,
                  height: img.height,
                  opacity: img.opacity,
                }}
                onPointerDown={
                  activeTool === 'select'
                    ? (e) =>
                        handleObjectPointerDown(
                          e,
                          'image',
                          img.id,
                          'move',
                          img.x,
                          img.y,
                          img.width,
                          img.height
                        )
                    : undefined
                }
                onPointerMove={
                  activeTool === 'select' ? handleObjectPointerMove : undefined
                }
                onPointerUp={
                  activeTool === 'select' ? handleObjectPointerUp : undefined
                }
                className={`absolute ${
                  activeTool === 'select'
                    ? 'pointer-events-auto cursor-move'
                    : 'pointer-events-none'
                } ${isSelected ? 'ring-2 ring-indigo-600 z-30' : 'z-10'}`}
              >
                <img
                  src={img.src}
                  alt={img.name}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
                {isSelected && activeTool === 'select' && (
                  <button
                    type="button"
                    aria-label="Resize image"
                    onPointerDown={(e) =>
                      handleObjectPointerDown(
                        e,
                        'image',
                        img.id,
                        'resize',
                        img.x,
                        img.y,
                        img.width,
                        img.height
                      )
                    }
                    onPointerMove={handleObjectPointerMove}
                    onPointerUp={handleObjectPointerUp}
                    className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-white border-2 border-indigo-600 rounded-xs cursor-nwse-resize"
                  />
                )}
              </div>
            );
          })}

          {/* Layer 3: Interactive Drawing & Stamp Canvas */}
          <canvas
            ref={strokeCanvasRef}
            data-testid="drawing-canvas"
            style={{ width: geo.pageWidth, height: geo.pageHeight }}
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerLeave={() => setHoverCell(null)}
            className={`absolute inset-0 z-20 touch-none ${cursorClass}`}
          />

          {/* Layer 4: Text Notes Overlay */}
          {doc.texts.map((item) => {
            const isSelected =
              selectedObject?.kind === 'text' && selectedObject.id === item.id;
            const isEditing = editingTextId === item.id;
            return (
              <div
                key={item.id}
                style={{
                  left: item.x,
                  top: item.y,
                  width: item.width,
                  height: item.height,
                  backgroundColor: item.bgColor
                    ? hexToRgba(item.bgColor, item.bgOpacity)
                    : 'transparent',
                }}
                onPointerDown={
                  objectsInteractive && !isEditing
                    ? (e) =>
                        handleObjectPointerDown(
                          e,
                          'text',
                          item.id,
                          'move',
                          item.x,
                          item.y,
                          item.width,
                          item.height
                        )
                    : undefined
                }
                onPointerMove={
                  objectsInteractive && !isEditing
                    ? handleObjectPointerMove
                    : undefined
                }
                onPointerUp={
                  objectsInteractive && !isEditing
                    ? handleObjectPointerUp
                    : undefined
                }
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onSelectObject({ kind: 'text', id: item.id });
                  setEditingTextId(item.id);
                }}
                className={`absolute rounded-md p-2 transition-shadow ${
                  objectsInteractive
                    ? 'pointer-events-auto cursor-move'
                    : 'pointer-events-none'
                } ${
                  isSelected
                    ? 'ring-2 ring-indigo-600 z-30'
                    : 'hover:ring-1 hover:ring-slate-300 z-20'
                }`}
              >
                {isEditing ? (
                  <textarea
                    value={item.text}
                    onChange={(e) =>
                      onUpdateText(item.id, { text: e.target.value })
                    }
                    onBlur={() => setEditingTextId(null)}
                    autoFocus
                    aria-label="Edit text note"
                    style={{
                      fontFamily: resolveFontFamily(item.fontFamily),
                      fontSize: item.fontSize,
                      color: item.color,
                      fontWeight: item.bold ? 700 : 400,
                      fontStyle: item.italic ? 'italic' : 'normal',
                      textAlign: item.align,
                    }}
                    className="w-full h-full bg-transparent outline-none resize-none leading-[1.35]"
                  />
                ) : (
                  <div
                    style={{
                      fontFamily: resolveFontFamily(item.fontFamily),
                      fontSize: item.fontSize,
                      color: item.color,
                      fontWeight: item.bold ? 700 : 400,
                      fontStyle: item.italic ? 'italic' : 'normal',
                      textAlign: item.align,
                    }}
                    className="w-full h-full overflow-hidden whitespace-pre-wrap break-words leading-[1.35]"
                  >
                    {item.text}
                  </div>
                )}

                {isSelected && objectsInteractive && !isEditing && (
                  <button
                    type="button"
                    aria-label="Resize text box"
                    onPointerDown={(e) =>
                      handleObjectPointerDown(
                        e,
                        'text',
                        item.id,
                        'resize',
                        item.x,
                        item.y,
                        item.width,
                        item.height
                      )
                    }
                    onPointerMove={handleObjectPointerMove}
                    onPointerUp={handleObjectPointerUp}
                    className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-white border-2 border-indigo-600 rounded-xs cursor-nwse-resize"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
