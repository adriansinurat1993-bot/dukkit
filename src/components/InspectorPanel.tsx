import React, { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Layers,
  Trash2,
  Grid3X3,
  Sparkles,
} from 'lucide-react';
import type {
  CenterAnchorMode,
  CenterNumberPlacement,
  CenterNumberStepMode,
  FontChoice,
  GridConfig,
  ImageItem,
  SelectedObject,
  StampSettings,
  TextItem,
  ToolType,
} from '../types/notebook';
import {
  GRID_PRESETS,
  PAPER_COLORS,
  PRESET_SYMBOLS,
  SYMBOL_COLORS,
  TINT_COLORS,
  type CellStatistics,
} from '../utils/gridLogic';

export interface PenSettings {
  color: string;
  width: number;
  opacity: number;
}

export interface EraserSettings {
  target: 'all' | 'strokes' | 'cells';
  size: number;
}

interface InspectorPanelProps {
  activeTool: ToolType;
  stampSettings: StampSettings;
  onStampSettingsChange: (next: StampSettings) => void;
  stampToggleMode: boolean;
  onStampToggleModeChange: (toggle: boolean) => void;
  penSettings: PenSettings;
  onPenSettingsChange: (next: PenSettings) => void;
  highlighterSettings: PenSettings;
  onHighlighterSettingsChange: (next: PenSettings) => void;
  eraserSettings: EraserSettings;
  onEraserSettingsChange: (next: EraserSettings) => void;
  grid: GridConfig;
  onGridChange: (next: GridConfig) => void;
  selectedObject: SelectedObject;
  selectedText: TextItem | null;
  onUpdateText: (id: string, patch: Partial<TextItem>) => void;
  onDeleteText: (id: string) => void;
  selectedImage: ImageItem | null;
  onUpdateImage: (id: string, patch: Partial<ImageItem>) => void;
  onDeleteImage: (id: string) => void;
  stats: CellStatistics;
  onClearCells: () => void;
  onClearStrokes: () => void;
  onLoadStarter: () => void;
}

const PEN_COLORS = [
  '#0f172a',
  '#334155',
  '#dc2626',
  '#2563eb',
  '#059669',
  '#d97706',
  '#7c3aed',
  '#db2777',
];

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  activeTool,
  stampSettings,
  onStampSettingsChange,
  stampToggleMode,
  onStampToggleModeChange,
  penSettings,
  onPenSettingsChange,
  highlighterSettings,
  onHighlighterSettingsChange,
  eraserSettings,
  onEraserSettingsChange,
  grid,
  onGridChange,
  selectedText,
  onUpdateText,
  onDeleteText,
  selectedImage,
  onUpdateImage,
  onDeleteImage,
  stats,
  onClearCells,
  onClearStrokes,
  onLoadStarter,
}) => {
  const [tab, setTab] = useState<'tool' | 'grid'>('tool');
  const [customChar, setCustomChar] = useState('');

  const activeStrokeSettings =
    activeTool === 'highlighter' ? highlighterSettings : penSettings;
  const updateActiveStrokeSettings =
    activeTool === 'highlighter' ? onHighlighterSettingsChange : onPenSettingsChange;

  return (
    <aside
      aria-label="Properties and Grid Setup"
      className="w-76 bg-white border-l border-slate-200 flex flex-col h-full shrink-0 z-20"
    >
      {/* Segmented Inspector Tabs */}
      <div className="p-3 border-b border-slate-200">
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('tool')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'tool'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tool Properties
          </button>
          <button
            type="button"
            onClick={() => setTab('grid')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              tab === 'grid'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Grid &amp; Page
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto panel-scroll p-4 space-y-5">
        {tab === 'grid' ? (
          <>
            {/* Document Header Settings */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-slate-900">Page Header</h2>
                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={grid.showHeader}
                    onChange={(e) =>
                      onGridChange({ ...grid, showHeader: e.target.checked })
                    }
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>Show header</span>
                </label>
              </div>
              {grid.showHeader && (
                <div className="space-y-2">
                  <div>
                    <label htmlFor="grid-title" className="block text-[11px] font-medium text-slate-500 mb-1">
                      Title
                    </label>
                    <input
                      id="grid-title"
                      type="text"
                      value={grid.title}
                      onChange={(e) => onGridChange({ ...grid, title: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:border-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="grid-subtitle" className="block text-[11px] font-medium text-slate-500 mb-1">
                      Subtitle
                    </label>
                    <input
                      id="grid-subtitle"
                      type="text"
                      value={grid.subtitle}
                      onChange={(e) =>
                        onGridChange({ ...grid, subtitle: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:border-indigo-500 outline-none"
                    />
                  </div>
                </div>
              )}
            </section>

            <hr className="border-slate-100" />

            {/* Grid Dimensions */}
            <section className="space-y-3">
              <div className="flex items-center gap-1.5">
                <Grid3X3 className="w-3.5 h-3.5 text-slate-500" />
                <h2 className="text-xs font-semibold text-slate-900">Grid Dimensions</h2>
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                {GRID_PRESETS.map((preset) => {
                  const active =
                    grid.cols === preset.cols && grid.rows === preset.rows;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        const ratio =
                          grid.cellSize > 0 ? grid.cellHeight / grid.cellSize : 1;
                        onGridChange({
                          ...grid,
                          cols: preset.cols,
                          rows: preset.rows,
                          cellSize: preset.cellSize,
                          cellHeight: Math.max(
                            14,
                            Math.min(120, Math.round(preset.cellSize * ratio))
                          ),
                        });
                      }}
                      className={`px-2 py-1.5 text-[11px] font-medium rounded-md border text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-medium text-slate-500">
                    Cell Shape (Bentuk Kotak)
                  </span>
                  <span className="font-mono-tabular text-[11px] text-slate-500">
                    {grid.cellSize}×{grid.cellHeight}px
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'square', label: 'Square (1:1)', ratio: 1, iconClass: 'w-3 h-3' },
                      { id: 'portrait-3-4', label: 'Portrait (3:4)', ratio: 4 / 3, iconClass: 'w-2.5 h-3.5' },
                      { id: 'portrait-2-3', label: 'Portrait (2:3)', ratio: 1.5, iconClass: 'w-2 h-3.5' },
                      { id: 'tall-1-2', label: 'Tall (1:2)', ratio: 2, iconClass: 'w-2 h-4' },
                    ] as const
                  ).map((shape) => {
                    const targetH = Math.max(
                      14,
                      Math.min(120, Math.round(grid.cellSize * shape.ratio))
                    );
                    const active = Math.abs(grid.cellHeight - targetH) <= 1;
                    return (
                      <button
                        key={shape.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onGridChange({
                            ...grid,
                            cellHeight: targetH,
                          })
                        }
                        className={`inline-flex items-center gap-2 px-2 py-1.5 text-[11px] font-medium rounded-md border text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`inline-block shrink-0 border-[1.5px] rounded-[1px] ${shape.iconClass} ${
                            active ? 'border-indigo-600 bg-indigo-100/70' : 'border-slate-400'
                          }`}
                        />
                        <span>{shape.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="grid-cols" className="block text-[11px] text-slate-500 mb-1">
                    Columns
                  </label>
                  <input
                    id="grid-cols"
                    type="number"
                    min={4}
                    max={40}
                    value={grid.cols}
                    onChange={(e) =>
                      onGridChange({
                        ...grid,
                        cols: Math.max(4, Math.min(40, Number(e.target.value) || 4)),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono-tabular border border-slate-200 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="grid-rows" className="block text-[11px] text-slate-500 mb-1">
                    Rows
                  </label>
                  <input
                    id="grid-rows"
                    type="number"
                    min={4}
                    max={50}
                    value={grid.rows}
                    onChange={(e) =>
                      onGridChange({
                        ...grid,
                        rows: Math.max(4, Math.min(50, Number(e.target.value) || 4)),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono-tabular border border-slate-200 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="grid-cellsize" className="block text-[11px] text-slate-500 mb-1">
                    Cell Width (px)
                  </label>
                  <input
                    id="grid-cellsize"
                    type="number"
                    min={14}
                    max={60}
                    value={grid.cellSize}
                    onChange={(e) =>
                      onGridChange({
                        ...grid,
                        cellSize: Math.max(14, Math.min(60, Number(e.target.value) || 24)),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono-tabular border border-slate-200 rounded-md"
                  />
                </div>
                <div>
                  <label htmlFor="grid-cellheight" className="block text-[11px] text-slate-500 mb-1">
                    Cell Height (px)
                  </label>
                  <input
                    id="grid-cellheight"
                    type="number"
                    min={14}
                    max={120}
                    value={grid.cellHeight}
                    onChange={(e) =>
                      onGridChange({
                        ...grid,
                        cellHeight: Math.max(14, Math.min(120, Number(e.target.value) || 24)),
                      })
                    }
                    className="w-full px-2 py-1.5 text-xs font-mono-tabular border border-slate-200 rounded-md"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={grid.showCoordinates}
                  onChange={(e) =>
                    onGridChange({ ...grid, showCoordinates: e.target.checked })
                  }
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Show A-Z / 1-N coordinates</span>
              </label>
            </section>

            <hr className="border-slate-100" />

            {/* Paper & Grid Line Styling */}
            <section className="space-y-3">
              <h2 className="text-xs font-semibold text-slate-900">Paper &amp; Lines</h2>
              <div>
                <span className="block text-[11px] text-slate-500 mb-1.5">Paper Tint</span>
                <div className="flex items-center gap-2">
                  {PAPER_COLORS.map((pc) => (
                    <button
                      key={pc.hex}
                      type="button"
                      onClick={() => onGridChange({ ...grid, paperColor: pc.hex })}
                      aria-label={`Paper color ${pc.name}`}
                      title={pc.name}
                      style={{ backgroundColor: pc.hex }}
                      className={`w-7 h-7 rounded-md border transition-transform cursor-pointer ${
                        grid.paperColor === pc.hex
                          ? 'ring-2 ring-indigo-600 border-indigo-600 scale-105'
                          : 'border-slate-300 hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <label htmlFor="grid-line-color" className="text-xs text-slate-700">
                  Grid Line Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="grid-line-color"
                    type="color"
                    value={grid.lineColor}
                    onChange={(e) =>
                      onGridChange({ ...grid, lineColor: e.target.value })
                    }
                    className="w-7 h-7 rounded border border-slate-200 p-0.5 cursor-pointer"
                  />
                  <span className="font-mono-tabular text-[11px] text-slate-500">
                    {grid.lineColor}
                  </span>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-600">Line Thickness</span>
                  <span className="font-mono-tabular text-slate-900 font-medium">
                    {grid.lineWidth}px
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.5}
                  step={0.5}
                  value={grid.lineWidth}
                  onChange={(e) =>
                    onGridChange({ ...grid, lineWidth: Number(e.target.value) })
                  }
                  className="w-full accent-indigo-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-600">Grid Opacity</span>
                  <span className="font-mono-tabular text-slate-900 font-medium">
                    {Math.round(grid.lineOpacity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  aria-label="Grid opacity"
                  value={grid.lineOpacity}
                  onChange={(e) =>
                    onGridChange({ ...grid, lineOpacity: Number(e.target.value) })
                  }
                  className="w-full accent-indigo-600"
                />
              </div>
            </section>

            <hr className="border-slate-100" />

            {/* Garis Tengah (Vertical & Horizontal Center Lines) */}
            <section className="space-y-3">
              <h2 className="text-xs font-semibold text-slate-900">
                Center Lines (Garis Tengah)
              </h2>

              {/* Anchor Mode: Line vs Box */}
              <div>
                <span className="block text-[11px] text-slate-500 mb-1">
                  Center Reference (Acuan)
                </span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      { id: 'line', label: 'Line (Garis)' },
                      { id: 'cell', label: 'Box (Kotak)' },
                    ] as Array<{ id: CenterAnchorMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        const isCell = opt.id === 'cell';
                        onGridChange({
                          ...grid,
                          centerAnchorMode: opt.id,
                          verticalCenterLine: isCell
                            ? Math.min(grid.cols - 1, Math.floor((grid.cols - 1) / 2))
                            : Math.floor(grid.cols / 2),
                          horizontalCenterLine: isCell
                            ? Math.min(grid.rows - 1, Math.floor((grid.rows - 1) / 2))
                            : Math.floor(grid.rows / 2),
                        });
                      }}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                        grid.centerAnchorMode === opt.id
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Vertical Center Line / Box */}
              {(() => {
                const isCell = grid.centerAnchorMode === 'cell';
                const maxCol = isCell ? Math.max(0, grid.cols - 1) : grid.cols;
                const midCol = isCell
                  ? Math.floor((grid.cols - 1) / 2)
                  : Math.floor(grid.cols / 2);
                const displayVal = isCell
                  ? Math.min(grid.cols, grid.verticalCenterLine + 1)
                  : grid.verticalCenterLine;
                const displayMid = isCell ? midCol + 1 : midCol;

                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={grid.showVerticalCenter}
                          onChange={(e) =>
                            onGridChange({
                              ...grid,
                              showVerticalCenter: e.target.checked,
                            })
                          }
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span>
                          {isCell ? 'Vertical Center Box' : 'Vertical Center Line'}
                        </span>
                      </label>
                      {grid.showVerticalCenter && (
                        <button
                          type="button"
                          onClick={() =>
                            onGridChange({
                              ...grid,
                              verticalCenterLine: midCol,
                            })
                          }
                          className="text-[11px] font-medium text-indigo-600 hover:underline cursor-pointer"
                        >
                          Mid ({displayMid})
                        </button>
                      )}
                    </div>
                    {grid.showVerticalCenter && (
                      <div className="flex items-center gap-2 pl-5">
                        <input
                          type="range"
                          min={isCell ? 1 : 0}
                          max={isCell ? grid.cols : maxCol}
                          step={1}
                          aria-label="Vertical center line position"
                          value={displayVal}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            onGridChange({
                              ...grid,
                              verticalCenterLine: isCell ? v - 1 : v,
                            });
                          }}
                          className="flex-1 accent-indigo-600"
                        />
                        <input
                          type="number"
                          min={isCell ? 1 : 0}
                          max={isCell ? grid.cols : maxCol}
                          aria-label="Vertical center line index"
                          value={displayVal}
                          onChange={(e) => {
                            const raw = Number(e.target.value);
                            const v = isCell
                              ? Math.max(0, Math.min(maxCol, (raw || 1) - 1))
                              : Math.max(0, Math.min(maxCol, raw || 0));
                            onGridChange({
                              ...grid,
                              verticalCenterLine: v,
                            });
                          }}
                          className="w-12 px-1.5 py-1 text-xs font-mono-tabular border border-slate-200 rounded-md text-center"
                        />
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Horizontal Center Line / Box */}
              {(() => {
                const isCell = grid.centerAnchorMode === 'cell';
                const maxRow = isCell ? Math.max(0, grid.rows - 1) : grid.rows;
                const midRow = isCell
                  ? Math.floor((grid.rows - 1) / 2)
                  : Math.floor(grid.rows / 2);
                const displayVal = isCell
                  ? Math.min(grid.rows, grid.horizontalCenterLine + 1)
                  : grid.horizontalCenterLine;
                const displayMid = isCell ? midRow + 1 : midRow;

                return (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={grid.showHorizontalCenter}
                          onChange={(e) =>
                            onGridChange({
                              ...grid,
                              showHorizontalCenter: e.target.checked,
                            })
                          }
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span>
                          {isCell ? 'Horizontal Center Box' : 'Horizontal Center Line'}
                        </span>
                      </label>
                      {grid.showHorizontalCenter && (
                        <button
                          type="button"
                          onClick={() =>
                            onGridChange({
                              ...grid,
                              horizontalCenterLine: midRow,
                            })
                          }
                          className="text-[11px] font-medium text-indigo-600 hover:underline cursor-pointer"
                        >
                          Mid ({displayMid})
                        </button>
                      )}
                    </div>
                    {grid.showHorizontalCenter && (
                      <div className="flex items-center gap-2 pl-5">
                        <input
                          type="range"
                          min={isCell ? 1 : 0}
                          max={isCell ? grid.rows : maxRow}
                          step={1}
                          aria-label="Horizontal center line position"
                          value={displayVal}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            onGridChange({
                              ...grid,
                              horizontalCenterLine: isCell ? v - 1 : v,
                            });
                          }}
                          className="flex-1 accent-indigo-600"
                        />
                        <input
                          type="number"
                          min={isCell ? 1 : 0}
                          max={isCell ? grid.rows : maxRow}
                          aria-label="Horizontal center line index"
                          value={displayVal}
                          onChange={(e) => {
                            const raw = Number(e.target.value);
                            const v = isCell
                              ? Math.max(0, Math.min(maxRow, (raw || 1) - 1))
                              : Math.max(0, Math.min(maxRow, raw || 0));
                            onGridChange({
                              ...grid,
                              horizontalCenterLine: v,
                            });
                          }}
                          className="w-12 px-1.5 py-1 text-xs font-mono-tabular border border-slate-200 rounded-md text-center"
                        />
                      </div>
                    )}
                  </div>
                );
              })()}

              {(grid.showVerticalCenter || grid.showHorizontalCenter) && (
                <div className="space-y-2.5 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="center-line-color" className="text-xs text-slate-700">
                      Center Line Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="center-line-color"
                        type="color"
                        value={grid.centerLineColor}
                        onChange={(e) =>
                          onGridChange({ ...grid, centerLineColor: e.target.value })
                        }
                        className="w-7 h-7 rounded border border-slate-200 p-0.5 cursor-pointer"
                      />
                      <span className="font-mono-tabular text-[11px] text-slate-500">
                        {grid.centerLineColor}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-600">Center Line Width</span>
                      <span className="font-mono-tabular text-slate-900 font-medium">
                        {grid.centerLineWidth}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={4}
                      step={0.5}
                      aria-label="Center line thickness"
                      value={grid.centerLineWidth}
                      onChange={(e) =>
                        onGridChange({
                          ...grid,
                          centerLineWidth: Number(e.target.value),
                        })
                      }
                      className="w-full accent-indigo-600"
                    />
                  </div>

                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={grid.showCenterNumbers}
                      onChange={(e) =>
                        onGridChange({
                          ...grid,
                          showCenterNumbers: e.target.checked,
                        })
                      }
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Show numbers (0, ±1, ±2...)</span>
                  </label>

                  {grid.showCenterNumbers && (
                    <div className="space-y-2">
                      <div>
                        <span className="block text-[11px] text-slate-500 mb-1">
                          Number Placement
                        </span>
                        <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                          {(
                            [
                              { id: 'edge', label: 'Edge' },
                              { id: 'axis', label: 'Axis' },
                              { id: 'both', label: 'Both' },
                            ] as Array<{ id: CenterNumberPlacement; label: string }>
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                onGridChange({
                                  ...grid,
                                  centerNumberPlacement: opt.id,
                                })
                              }
                              className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                                grid.centerNumberPlacement === opt.id
                                  ? 'bg-white text-slate-900 shadow-xs'
                                  : 'text-slate-600'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {grid.centerAnchorMode === 'line' && (
                        <div>
                          <span className="block text-[11px] text-slate-500 mb-1">
                            Numbering Mode
                          </span>
                          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                            {(
                              [
                                { id: 'lines', label: 'Lines (0, ±1)' },
                                { id: 'cells-zero', label: 'Boxes (0, ±1)' },
                              ] as Array<{ id: CenterNumberStepMode; label: string }>
                            ).map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() =>
                                  onGridChange({
                                    ...grid,
                                    centerNumberStepMode: opt.id,
                                  })
                                }
                                className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                                  grid.centerNumberStepMode === opt.id
                                    ? 'bg-white text-slate-900 shadow-xs'
                                    : 'text-slate-600'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {grid.showHorizontalCenter && (
                        <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={grid.verticalAxisUpPositive}
                            onChange={(e) =>
                              onGridChange({
                                ...grid,
                                verticalAxisUpPositive: e.target.checked,
                              })
                            }
                            className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                          />
                          <span>Up is positive (+) / Down is (-)</span>
                        </label>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>

            <hr className="border-slate-100" />

            {/* Reset & Starter Actions */}
            <section className="space-y-2">
              <h2 className="text-xs font-semibold text-slate-900">Quick Reset</h2>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onClearCells}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors cursor-pointer"
                >
                  Clear Stamps
                </button>
                <button
                  type="button"
                  onClick={onClearStrokes}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors cursor-pointer"
                >
                  Clear Drawings
                </button>
              </div>
              <button
                type="button"
                onClick={onLoadStarter}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Load Example Grid</span>
              </button>
            </section>
          </>
        ) : (
          <>
            {/* Selected Text Object Inspector */}
            {selectedText && (
              <section className="space-y-3 pb-4 border-b border-slate-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-slate-900">Selected Text</h2>
                  <button
                    type="button"
                    onClick={() => onDeleteText(selectedText.id)}
                    aria-label="Delete selected text"
                    className="p-1 text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <textarea
                  rows={3}
                  value={selectedText.text}
                  onChange={(e) =>
                    onUpdateText(selectedText.id, { text: e.target.value })
                  }
                  aria-label="Text note content"
                  className="w-full px-2.5 py-2 text-xs border border-slate-200 rounded-md focus:border-indigo-500 outline-none resize-y"
                />

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="text-font" className="block text-[11px] text-slate-500 mb-1">
                      Font
                    </label>
                    <select
                      id="text-font"
                      value={selectedText.fontFamily}
                      onChange={(e) =>
                        onUpdateText(selectedText.id, {
                          fontFamily: e.target.value as FontChoice,
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs border border-slate-200 rounded-md bg-white"
                    >
                      <option value="sans">DM Sans</option>
                      <option value="serif">Lora Serif</option>
                      <option value="hand">Handwriting</option>
                      <option value="mono">Monospace</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="text-size" className="block text-[11px] text-slate-500 mb-1">
                      Size (px)
                    </label>
                    <input
                      id="text-size"
                      type="number"
                      min={10}
                      max={48}
                      value={selectedText.fontSize}
                      onChange={(e) =>
                        onUpdateText(selectedText.id, {
                          fontSize: Math.max(10, Math.min(48, Number(e.target.value) || 14)),
                        })
                      }
                      className="w-full px-2 py-1.5 text-xs font-mono-tabular border border-slate-200 rounded-md"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 border border-slate-200 rounded-md p-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateText(selectedText.id, { bold: !selectedText.bold })
                      }
                      aria-label="Bold text"
                      aria-pressed={selectedText.bold}
                      className={`p-1.5 rounded cursor-pointer ${
                        selectedText.bold ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Bold className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateText(selectedText.id, { italic: !selectedText.italic })
                      }
                      aria-label="Italic text"
                      aria-pressed={selectedText.italic}
                      className={`p-1.5 rounded cursor-pointer ${
                        selectedText.italic ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Italic className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1 border border-slate-200 rounded-md p-0.5">
                    {(['left', 'center', 'right'] as const).map((al) => {
                      const Icon =
                        al === 'left'
                          ? AlignLeft
                          : al === 'center'
                          ? AlignCenter
                          : AlignRight;
                      return (
                        <button
                          key={al}
                          type="button"
                          onClick={() => onUpdateText(selectedText.id, { align: al })}
                          aria-label={`Align ${al}`}
                          aria-pressed={selectedText.align === al}
                          className={`p-1.5 rounded cursor-pointer ${
                            selectedText.align === al
                              ? 'bg-slate-900 text-white'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-600">Text Color</span>
                  <input
                    type="color"
                    aria-label="Text color"
                    value={selectedText.color}
                    onChange={(e) =>
                      onUpdateText(selectedText.id, { color: e.target.value })
                    }
                    className="w-7 h-7 rounded border border-slate-200 p-0.5 cursor-pointer"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-600">Note Tint Background</span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateText(selectedText.id, {
                          bgColor: selectedText.bgColor ? null : '#fef3c7',
                        })
                      }
                      className="text-[11px] font-medium text-indigo-600 hover:underline cursor-pointer"
                    >
                      {selectedText.bgColor ? 'Remove bg' : 'Add tint'}
                    </button>
                  </div>
                  {selectedText.bgColor && (
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label="Text background color"
                        value={selectedText.bgColor}
                        onChange={(e) =>
                          onUpdateText(selectedText.id, { bgColor: e.target.value })
                        }
                        className="w-7 h-7 rounded border border-slate-200 p-0.5 cursor-pointer"
                      />
                      <input
                        type="range"
                        min={0.15}
                        max={1}
                        step={0.05}
                        value={selectedText.bgOpacity}
                        onChange={(e) =>
                          onUpdateText(selectedText.id, {
                            bgOpacity: Number(e.target.value),
                          })
                        }
                        className="flex-1 accent-indigo-600"
                      />
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Selected Image Object Inspector */}
            {selectedImage && (
              <section className="space-y-3 pb-4 border-b border-slate-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-slate-900 truncate pr-2">
                    Image: {selectedImage.name}
                  </h2>
                  <button
                    type="button"
                    onClick={() => onDeleteImage(selectedImage.id)}
                    aria-label="Delete selected image"
                    className="p-1 text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-600">Image Opacity</span>
                    <span className="font-mono-tabular font-medium">
                      {Math.round(selectedImage.opacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={selectedImage.opacity}
                    onChange={(e) =>
                      onUpdateImage(selectedImage.id, {
                        opacity: Number(e.target.value),
                      })
                    }
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="img-w" className="block text-[11px] text-slate-500 mb-1">
                      Width (px)
                    </label>
                    <input
                      id="img-w"
                      type="number"
                      min={24}
                      max={1200}
                      value={Math.round(selectedImage.width)}
                      onChange={(e) =>
                        onUpdateImage(selectedImage.id, {
                          width: Math.max(24, Number(e.target.value) || 24),
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono-tabular border border-slate-200 rounded-md"
                    />
                  </div>
                  <div>
                    <label htmlFor="img-h" className="block text-[11px] text-slate-500 mb-1">
                      Height (px)
                    </label>
                    <input
                      id="img-h"
                      type="number"
                      min={24}
                      max={1200}
                      value={Math.round(selectedImage.height)}
                      onChange={(e) =>
                        onUpdateImage(selectedImage.id, {
                          height: Math.max(24, Number(e.target.value) || 24),
                        })
                      }
                      className="w-full px-2 py-1 text-xs font-mono-tabular border border-slate-200 rounded-md"
                    />
                  </div>
                </div>
              </section>
            )}

            {/* Stamp Tool Controls */}
            {activeTool === 'stamp' && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold text-slate-900">
                    Cell Stamp (X / O / *)
                  </h2>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={stampSettings.tintOnly}
                      onChange={(e) =>
                        onStampSettingsChange({
                          ...stampSettings,
                          tintOnly: e.target.checked,
                        })
                      }
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Tint only</span>
                  </label>
                </div>

                {/* Symbol Picker */}
                {!stampSettings.tintOnly && (
                  <div className="space-y-2">
                    <span className="block text-[11px] font-medium text-slate-500">
                      Select Icon
                    </span>
                    <div className="grid grid-cols-5 gap-1.5">
                      {PRESET_SYMBOLS.map((sym) => {
                        const active = stampSettings.symbol === sym.char;
                        return (
                          <button
                            key={sym.id}
                            type="button"
                            onClick={() =>
                              onStampSettingsChange({
                                ...stampSettings,
                                symbol: sym.char,
                                tintOnly: false,
                              })
                            }
                            aria-label={`Symbol ${sym.label}`}
                            aria-pressed={active}
                            title={sym.label}
                            className={`h-9 rounded-lg border text-sm font-bold flex items-center justify-center transition-all cursor-pointer ${
                              active
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600'
                                : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                            }`}
                          >
                            {sym.char}
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom character input */}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        maxLength={2}
                        value={customChar}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomChar(val);
                          if (val.trim()) {
                            onStampSettingsChange({
                              ...stampSettings,
                              symbol: val.trim(),
                              tintOnly: false,
                            });
                          }
                        }}
                        placeholder="Custom char (A, 1, ?)"
                        aria-label="Custom cell symbol"
                        className="flex-1 px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:border-indigo-500 outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* Symbol Color */}
                {!stampSettings.tintOnly && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-slate-500">
                        Icon Color
                      </span>
                      <span className="font-mono-tabular text-[11px] text-slate-500">
                        {stampSettings.symbolColor}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {SYMBOL_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() =>
                            onStampSettingsChange({
                              ...stampSettings,
                              symbolColor: hex,
                            })
                          }
                          aria-label={`Icon color ${hex}`}
                          style={{ backgroundColor: hex }}
                          className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                            stampSettings.symbolColor === hex
                              ? 'ring-2 ring-offset-1 ring-indigo-600 border-white scale-110'
                              : 'border-slate-200 hover:scale-105'
                          }`}
                        />
                      ))}
                      <input
                        type="color"
                        aria-label="Custom icon color"
                        value={stampSettings.symbolColor}
                        onChange={(e) =>
                          onStampSettingsChange({
                            ...stampSettings,
                            symbolColor: e.target.value,
                          })
                        }
                        className="w-6 h-6 rounded-full border border-slate-200 p-0 overflow-hidden cursor-pointer"
                      />
                    </div>
                  </div>
                )}

                {/* Cell Background Tint Color */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-slate-500">
                      Cell Tint Color
                    </span>
                    <span className="font-mono-tabular text-[11px] text-slate-500">
                      {stampSettings.tintColor ?? 'None'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {TINT_COLORS.map((tc) => {
                      const active = stampSettings.tintColor === tc.hex;
                      return (
                        <button
                          key={tc.name}
                          type="button"
                          onClick={() =>
                            onStampSettingsChange({
                              ...stampSettings,
                              tintColor: tc.hex,
                            })
                          }
                          aria-label={`Cell tint ${tc.name}`}
                          title={tc.name}
                          style={{
                            backgroundColor: tc.hex ?? '#ffffff',
                          }}
                          className={`w-6 h-6 rounded-md border flex items-center justify-center text-[10px] font-bold transition-transform cursor-pointer ${
                            active
                              ? 'ring-2 ring-offset-1 ring-indigo-600 border-indigo-600 scale-110'
                              : 'border-slate-300 hover:scale-105'
                          }`}
                        >
                          {tc.hex === null && (
                            <span className="text-slate-400">/</span>
                          )}
                        </button>
                      );
                    })}
                    <input
                      type="color"
                      aria-label="Custom cell tint color"
                      value={stampSettings.tintColor ?? '#bae6fd'}
                      onChange={(e) =>
                        onStampSettingsChange({
                          ...stampSettings,
                          tintColor: e.target.value,
                        })
                      }
                      className="w-6 h-6 rounded-md border border-slate-200 p-0 overflow-hidden cursor-pointer"
                    />
                  </div>
                </div>

                {/* Tint Opacity & Symbol Size */}
                {stampSettings.tintColor && (
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-600">Tint Opacity</span>
                      <span className="font-mono-tabular font-medium">
                        {Math.round(stampSettings.tintOpacity * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.15}
                      max={1}
                      step={0.05}
                      value={stampSettings.tintOpacity}
                      onChange={(e) =>
                        onStampSettingsChange({
                          ...stampSettings,
                          tintOpacity: Number(e.target.value),
                        })
                      }
                      className="w-full accent-indigo-600"
                    />
                  </div>
                )}

                {!stampSettings.tintOnly && (
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-600">Icon Size</span>
                      <span className="font-mono-tabular font-medium">
                        {Math.round(stampSettings.symbolScale * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.45}
                      max={0.95}
                      step={0.05}
                      value={stampSettings.symbolScale}
                      onChange={(e) =>
                        onStampSettingsChange({
                          ...stampSettings,
                          symbolScale: Number(e.target.value),
                        })
                      }
                      className="w-full accent-indigo-600"
                    />
                  </div>
                )}

                {/* Click Mode */}
                <div className="pt-1">
                  <span className="block text-[11px] font-medium text-slate-500 mb-1.5">
                    Click Behavior
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => onStampToggleModeChange(true)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                        stampToggleMode
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Toggle Click
                    </button>
                    <button
                      type="button"
                      onClick={() => onStampToggleModeChange(false)}
                      className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                        !stampToggleMode
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Brush Drag
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Right-click any cell to erase it quickly.
                  </p>
                </div>
              </section>
            )}

            {/* Pen / Highlighter / Line Controls */}
            {(activeTool === 'pen' ||
              activeTool === 'highlighter' ||
              activeTool === 'line') && (
              <section className="space-y-4">
                <h2 className="text-xs font-semibold text-slate-900 capitalize">
                  {activeTool} Settings
                </h2>

                <div className="space-y-2">
                  <span className="block text-[11px] font-medium text-slate-500">
                    Ink Color
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {PEN_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() =>
                          updateActiveStrokeSettings({
                            ...activeStrokeSettings,
                            color: hex,
                          })
                        }
                        aria-label={`Ink color ${hex}`}
                        style={{ backgroundColor: hex }}
                        className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                          activeStrokeSettings.color === hex
                            ? 'ring-2 ring-offset-1 ring-indigo-600 border-white scale-110'
                            : 'border-slate-200 hover:scale-105'
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      aria-label="Custom ink color"
                      value={activeStrokeSettings.color}
                      onChange={(e) =>
                        updateActiveStrokeSettings({
                          ...activeStrokeSettings,
                          color: e.target.value,
                        })
                      }
                      className="w-6 h-6 rounded-full border border-slate-200 p-0 overflow-hidden cursor-pointer"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-600">Stroke Width</span>
                    <span className="font-mono-tabular font-medium">
                      {activeStrokeSettings.width}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={activeTool === 'highlighter' ? 8 : 1}
                    max={activeTool === 'highlighter' ? 32 : 18}
                    step={1}
                    value={activeStrokeSettings.width}
                    onChange={(e) =>
                      updateActiveStrokeSettings({
                        ...activeStrokeSettings,
                        width: Number(e.target.value),
                      })
                    }
                    className="w-full accent-indigo-600"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-600">Opacity</span>
                    <span className="font-mono-tabular font-medium">
                      {Math.round(activeStrokeSettings.opacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={activeStrokeSettings.opacity}
                    onChange={(e) =>
                      updateActiveStrokeSettings({
                        ...activeStrokeSettings,
                        opacity: Number(e.target.value),
                      })
                    }
                    className="w-full accent-indigo-600"
                  />
                </div>
              </section>
            )}

            {/* Eraser Controls */}
            {activeTool === 'eraser' && (
              <section className="space-y-4">
                <h2 className="text-xs font-semibold text-slate-900">Eraser Settings</h2>
                <div className="space-y-1.5">
                  <span className="block text-[11px] font-medium text-slate-500">
                    Erase Target
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
                    {(
                      [
                        { id: 'all', label: 'All' },
                        { id: 'strokes', label: 'Strokes' },
                        { id: 'cells', label: 'Stamps' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onEraserSettingsChange({
                            ...eraserSettings,
                            target: opt.id,
                          })
                        }
                        className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                          eraserSettings.target === opt.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-600">Eraser Radius</span>
                    <span className="font-mono-tabular font-medium">
                      {eraserSettings.size}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={36}
                    step={2}
                    value={eraserSettings.size}
                    onChange={(e) =>
                      onEraserSettingsChange({
                        ...eraserSettings,
                        size: Number(e.target.value),
                      })
                    }
                    className="w-full accent-indigo-600"
                  />
                </div>
              </section>
            )}

            {activeTool === 'text' && !selectedText && (
              <section className="space-y-2">
                <h2 className="text-xs font-semibold text-slate-900">Text Note Tool</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Click anywhere on the grid paper to place a new text note. Double-click any text box to edit it directly.
                </p>
              </section>
            )}

            {activeTool === 'select' && !selectedText && !selectedImage && (
              <section className="space-y-2">
                <h2 className="text-xs font-semibold text-slate-900">Select &amp; Arrange</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Click a text note or uploaded image on the sheet to move, resize, or customize its style.
                </p>
              </section>
            )}

            {activeTool === 'pan' && (
              <section className="space-y-2">
                <h2 className="text-xs font-semibold text-slate-900">Pan Canvas</h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Drag across the canvas to pan around the grid sheet, or hold Space while dragging with any tool.
                </p>
              </section>
            )}

            {/* Live Cell Summary */}
            <hr className="border-slate-100" />
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-slate-500" />
                  <h2 className="text-xs font-semibold text-slate-900">Grid Summary</h2>
                </div>
                <span className="font-mono-tabular text-[11px] text-slate-500">
                  {stats.totalStamped} / {stats.totalCells}
                </span>
              </div>
              {stats.bySymbol.length === 0 ? (
                <p className="text-xs text-slate-400">
                  No stamped cells yet. Click any grid cell with X-O tool.
                </p>
              ) : (
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-700 font-mono-tabular">
                  {stats.bySymbol.map((item) => (
                    <span key={item.symbol}>
                      <strong className="font-semibold text-slate-900">
                        {item.symbol}
                      </strong>
                      : {item.count}
                    </span>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </aside>
  );
};
