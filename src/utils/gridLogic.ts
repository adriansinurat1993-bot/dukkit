import type {
  CellData,
  GridConfig,
  ImageItem,
  NotebookDocument,
  PageGeometry,
  Point,
  StampSettings,
  Stroke,
  TextItem,
} from '../types/notebook';

export const PRESET_SYMBOLS: Array<{ id: string; label: string; char: string }> = [
  { id: 'x', label: 'X', char: 'X' },
  { id: 'o', label: 'O', char: 'O' },
  { id: 'asterisk', label: 'Asterisk (*)', char: '*' },
  { id: 'check', label: 'Check (✓)', char: '✓' },
  { id: 'star', label: 'Star (★)', char: '★' },
  { id: 'triangle', label: 'Triangle (▲)', char: '▲' },
  { id: 'square', label: 'Square (■)', char: '■' },
  { id: 'dot', label: 'Dot (●)', char: '●' },
  { id: 'plus', label: 'Plus (+)', char: '+' },
  { id: 'heart', label: 'Heart (♥)', char: '♥' },
];

export const SYMBOL_COLORS = [
  '#0f172a', // Slate 900
  '#dc2626', // Red
  '#2563eb', // Blue
  '#059669', // Emerald
  '#d97706', // Amber
  '#7c3aed', // Violet
  '#db2777', // Pink
  '#0891b2', // Cyan
];

export const TINT_COLORS: Array<{ name: string; hex: string | null }> = [
  { name: 'None', hex: null },
  { name: 'Sky', hex: '#bae6fd' },
  { name: 'Mint', hex: '#a7f3d0' },
  { name: 'Amber', hex: '#fde68a' },
  { name: 'Rose', hex: '#fecdd3' },
  { name: 'Lavender', hex: '#ddd6fe' },
  { name: 'Peach', hex: '#fed7aa' },
  { name: 'Slate', hex: '#cbd5e1' },
];

export const PAPER_COLORS: Array<{ name: string; hex: string }> = [
  { name: 'Pure White', hex: '#ffffff' },
  { name: 'Warm Ivory', hex: '#faf8f3' },
  { name: 'Cool Mist', hex: '#f8fafc' },
  { name: 'Drafting Cream', hex: '#fefce8' },
];

export const GRID_PRESETS: Array<{ label: string; cols: number; rows: number; cellSize: number }> = [
  { label: '20 × 28 (Notebook)', cols: 20, rows: 28, cellSize: 28 },
  { label: '16 × 22 (Wide)', cols: 16, rows: 22, cellSize: 34 },
  { label: '24 × 32 (Dense)', cols: 24, rows: 32, cellSize: 24 },
  { label: '12 × 12 (Square)', cols: 12, rows: 12, cellSize: 44 },
];

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function parseCellKey(key: string): { row: number; col: number } | null {
  const parts = key.split(',');
  if (parts.length !== 2) return null;
  const row = Number(parts[0]);
  const col = Number(parts[1]);
  if (!Number.isInteger(row) || !Number.isInteger(col)) return null;
  return { row, col };
}

export function getCellDimensions(grid: Pick<GridConfig, 'cellSize'> & Partial<Pick<GridConfig, 'cellHeight'>>): {
  cellWidth: number;
  cellHeight: number;
} {
  const cellWidth = Math.max(8, grid.cellSize || 24);
  const cellHeight = Math.max(8, grid.cellHeight ?? cellWidth);
  return { cellWidth, cellHeight };
}

export function normalizeGridConfig(
  raw: Partial<GridConfig> & Pick<GridConfig, 'cols' | 'rows' | 'cellSize'>
): GridConfig {
  const cols = raw.cols;
  const rows = raw.rows;
  const anchorMode = raw.centerAnchorMode ?? 'line';
  const maxColIdx = anchorMode === 'cell' ? Math.max(0, cols - 1) : cols;
  const maxRowIdx = anchorMode === 'cell' ? Math.max(0, rows - 1) : rows;
  const defaultCol =
    anchorMode === 'cell' ? Math.floor((cols - 1) / 2) : Math.floor(cols / 2);
  const defaultRow =
    anchorMode === 'cell' ? Math.floor((rows - 1) / 2) : Math.floor(rows / 2);

  return {
    cols,
    rows,
    cellSize: raw.cellSize,
    cellHeight:
      typeof raw.cellHeight === 'number' && raw.cellHeight >= 12
        ? raw.cellHeight
        : raw.cellSize,
    lineColor: raw.lineColor ?? '#1e293b',
    lineOpacity: typeof raw.lineOpacity === 'number' ? raw.lineOpacity : 1,
    lineWidth: typeof raw.lineWidth === 'number' ? raw.lineWidth : 1,
    paperColor: raw.paperColor ?? '#ffffff',
    showHeader: raw.showHeader ?? true,
    title: raw.title ?? 'Motif Ulos',
    subtitle: raw.subtitle ?? 'Catatan Bebas & Grid X-O',
    showCoordinates: raw.showCoordinates ?? false,
    centerAnchorMode: anchorMode,
    showVerticalCenter: raw.showVerticalCenter ?? false,
    verticalCenterLine:
      typeof raw.verticalCenterLine === 'number'
        ? Math.max(0, Math.min(maxColIdx, raw.verticalCenterLine))
        : defaultCol,
    showHorizontalCenter: raw.showHorizontalCenter ?? false,
    horizontalCenterLine:
      typeof raw.horizontalCenterLine === 'number'
        ? Math.max(0, Math.min(maxRowIdx, raw.horizontalCenterLine))
        : defaultRow,
    centerLineColor: raw.centerLineColor ?? '#dc2626',
    centerLineWidth: typeof raw.centerLineWidth === 'number' ? raw.centerLineWidth : 2,
    showCenterNumbers: raw.showCenterNumbers ?? true,
    centerNumberPlacement: raw.centerNumberPlacement ?? 'edge',
    centerNumberStepMode: raw.centerNumberStepMode ?? 'lines',
    verticalAxisUpPositive: raw.verticalAxisUpPositive ?? true,
  };
}

export interface AxisTick {
  label: string;
  offsetPx: number;
  isZero: boolean;
}

export function computeCenterAxisLabels(grid: GridConfig): {
  horizontalTicks: AxisTick[];
  verticalTicks: AxisTick[];
} {
  const { cellWidth, cellHeight } = getCellDimensions(grid);
  const horizontalTicks: AxisTick[] = [];
  const verticalTicks: AxisTick[] = [];

  if (grid.showVerticalCenter && grid.showCenterNumbers) {
    if (grid.centerAnchorMode === 'cell') {
      const center = Math.max(0, Math.min(grid.cols - 1, grid.verticalCenterLine));
      for (let c = 0; c < grid.cols; c += 1) {
        const val = c - center;
        horizontalTicks.push({
          label: String(val),
          offsetPx: (c + 0.5) * cellWidth,
          isZero: val === 0,
        });
      }
    } else {
      const center = Math.max(0, Math.min(grid.cols, grid.verticalCenterLine));
      if (grid.centerNumberStepMode === 'lines') {
        for (let c = 0; c <= grid.cols; c += 1) {
          const val = c - center;
          horizontalTicks.push({
            label: String(val),
            offsetPx: c * cellWidth,
            isZero: val === 0,
          });
        }
      } else {
        for (let c = 0; c < grid.cols; c += 1) {
          const val = c >= center ? c - center : c - center + 1;
          horizontalTicks.push({
            label: String(val),
            offsetPx: (c + 0.5) * cellWidth,
            isZero: val === 0,
          });
        }
      }
    }
  }

  if (grid.showHorizontalCenter && grid.showCenterNumbers) {
    const sign = grid.verticalAxisUpPositive ? -1 : 1;
    if (grid.centerAnchorMode === 'cell') {
      const center = Math.max(0, Math.min(grid.rows - 1, grid.horizontalCenterLine));
      for (let r = 0; r < grid.rows; r += 1) {
        const raw = (r - center) * sign;
        const val = Object.is(raw, -0) ? 0 : raw;
        verticalTicks.push({
          label: String(val),
          offsetPx: (r + 0.5) * cellHeight,
          isZero: val === 0,
        });
      }
    } else {
      const center = Math.max(0, Math.min(grid.rows, grid.horizontalCenterLine));
      if (grid.centerNumberStepMode === 'lines') {
        for (let r = 0; r <= grid.rows; r += 1) {
          const raw = (r - center) * sign;
          const val = Object.is(raw, -0) ? 0 : raw;
          verticalTicks.push({
            label: String(val),
            offsetPx: r * cellHeight,
            isZero: val === 0,
          });
        }
      } else {
        for (let r = 0; r < grid.rows; r += 1) {
          let val: number;
          if (grid.verticalAxisUpPositive) {
            val = r < center ? center - 1 - r : -(r - center);
          } else {
            val = r >= center ? r - center : r - center + 1;
          }
          const cleanVal = Object.is(val, -0) ? 0 : val;
          verticalTicks.push({
            label: String(cleanVal),
            offsetPx: (r + 0.5) * cellHeight,
            isZero: cleanVal === 0,
          });
        }
      }
    }
  }

  return { horizontalTicks, verticalTicks };
}

export function getPageGeometry(grid: GridConfig): PageGeometry {
  const { cellWidth, cellHeight } = getCellDimensions(grid);
  const marginX = 44;
  const marginTop = 32;
  const marginBottom = 40;
  const headerHeight = grid.showHeader ? 72 : 0;
  const needsEdgeAxisGutter =
    (grid.showVerticalCenter || grid.showHorizontalCenter) &&
    grid.showCenterNumbers &&
    grid.centerNumberPlacement !== 'axis';
  const coordGutter = grid.showCoordinates || needsEdgeAxisGutter ? 26 : 0;
  const gridWidth = grid.cols * cellWidth;
  const gridHeight = grid.rows * cellHeight;
  const gridX = marginX + coordGutter;
  const gridY = marginTop + headerHeight + coordGutter;
  const pageWidth = marginX * 2 + coordGutter + gridWidth;
  const pageHeight = marginTop + headerHeight + coordGutter + gridHeight + marginBottom;

  return {
    marginX,
    marginTop,
    marginBottom,
    headerHeight,
    coordGutter,
    gridX,
    gridY,
    gridWidth,
    gridHeight,
    pageWidth,
    pageHeight,
  };
}

export function pointToCell(
  x: number,
  y: number,
  grid: GridConfig
): { row: number; col: number } | null {
  const { cellWidth, cellHeight } = getCellDimensions(grid);
  const geo = getPageGeometry(grid);
  const relX = x - geo.gridX;
  const relY = y - geo.gridY;
  if (relX < 0 || relY < 0 || relX >= geo.gridWidth || relY >= geo.gridHeight) {
    return null;
  }
  const col = Math.floor(relX / cellWidth);
  const row = Math.floor(relY / cellHeight);
  if (row < 0 || row >= grid.rows || col < 0 || col >= grid.cols) {
    return null;
  }
  return { row, col };
}

export function cellsAreEqual(a: CellData | undefined, b: CellData): boolean {
  if (!a) return false;
  return (
    a.symbol === b.symbol &&
    a.symbolColor === b.symbolColor &&
    a.tintColor === b.tintColor &&
    Math.abs(a.tintOpacity - b.tintOpacity) < 0.001 &&
    Math.abs(a.symbolScale - b.symbolScale) < 0.001
  );
}

export function applyStampToCells(
  cells: Record<string, CellData>,
  row: number,
  col: number,
  settings: StampSettings,
  mode: 'set' | 'toggle' | 'clear' = 'set'
): Record<string, CellData> {
  const key = cellKey(row, col);
  if (mode === 'clear') {
    if (!(key in cells)) return cells;
    const next = { ...cells };
    delete next[key];
    return next;
  }

  const target: CellData = {
    symbol: settings.tintOnly ? '' : settings.symbol,
    symbolColor: settings.symbolColor,
    tintColor: settings.tintColor,
    tintOpacity: settings.tintOpacity,
    symbolScale: settings.symbolScale,
  };

  if (!target.symbol && !target.tintColor) {
    if (!(key in cells)) return cells;
    const next = { ...cells };
    delete next[key];
    return next;
  }

  const existing = cells[key];
  if (mode === 'toggle' && cellsAreEqual(existing, target)) {
    const next = { ...cells };
    delete next[key];
    return next;
  }

  if (cellsAreEqual(existing, target)) {
    return cells;
  }

  return {
    ...cells,
    [key]: target,
  };
}

export interface CellStatistics {
  totalStamped: number;
  totalCells: number;
  bySymbol: Array<{ symbol: string; count: number }>;
  byTint: Array<{ tintColor: string; count: number }>;
}

export function computeCellStatistics(
  cells: Record<string, CellData>,
  grid: GridConfig
): CellStatistics {
  const symbolCounts = new Map<string, number>();
  const tintCounts = new Map<string, number>();
  let totalStamped = 0;

  for (const [key, cell] of Object.entries(cells)) {
    const parsed = parseCellKey(key);
    if (!parsed) continue;
    if (parsed.row < 0 || parsed.row >= grid.rows || parsed.col < 0 || parsed.col >= grid.cols) {
      continue;
    }
    if (!cell.symbol && !cell.tintColor) continue;
    totalStamped += 1;
    if (cell.symbol) {
      symbolCounts.set(cell.symbol, (symbolCounts.get(cell.symbol) ?? 0) + 1);
    }
    if (cell.tintColor) {
      tintCounts.set(cell.tintColor, (tintCounts.get(cell.tintColor) ?? 0) + 1);
    }
  }

  const bySymbol = Array.from(symbolCounts.entries())
    .map(([symbol, count]) => ({ symbol, count }))
    .sort((a, b) => b.count - a.count || a.symbol.localeCompare(b.symbol));

  const byTint = Array.from(tintCounts.entries())
    .map(([tintColor, count]) => ({ tintColor, count }))
    .sort((a, b) => b.count - a.count);

  return {
    totalStamped,
    totalCells: grid.rows * grid.cols,
    bySymbol,
    byTint,
  };
}

export function distancePointToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return Math.hypot(p.x - a.x, p.y - a.y);
  }
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return Math.hypot(p.x - projX, p.y - projY);
}

export function hitTestStroke(stroke: Stroke, x: number, y: number, radius: number): boolean {
  const threshold = radius + stroke.width * 0.5;
  const pts = stroke.points;
  if (pts.length === 0) return false;
  if (pts.length === 1) {
    return Math.hypot(x - pts[0].x, y - pts[0].y) <= threshold;
  }
  const target: Point = { x, y };
  for (let i = 0; i < pts.length - 1; i += 1) {
    if (distancePointToSegment(target, pts[i], pts[i + 1]) <= threshold) {
      return true;
    }
  }
  return false;
}

export function hitTestText(texts: TextItem[], x: number, y: number): TextItem | null {
  for (let i = texts.length - 1; i >= 0; i -= 1) {
    const item = texts[i];
    if (
      x >= item.x &&
      x <= item.x + item.width &&
      y >= item.y &&
      y <= item.y + item.height
    ) {
      return item;
    }
  }
  return null;
}

export function hitTestImage(images: ImageItem[], x: number, y: number): ImageItem | null {
  for (let i = images.length - 1; i >= 0; i -= 1) {
    const item = images[i];
    if (
      x >= item.x &&
      x <= item.x + item.width &&
      y >= item.y &&
      y <= item.y + item.height
    ) {
      return item;
    }
  }
  return null;
}

export function columnLabel(colIndex: number): string {
  let n = colIndex;
  let label = '';
  while (n >= 0) {
    label = String.fromCharCode(65 + (n % 26)) + label;
    n = Math.floor(n / 26) - 1;
  }
  return label;
}

export interface SheetExportData {
  matrixRows: string[][];
  tintRows: string[][];
  summaryRows: Array<Array<string | number>>;
}

export function buildSheetData(doc: NotebookDocument): SheetExportData {
  const { grid, cells, texts } = doc;
  const headerRow = ['Row \\ Col'];
  for (let c = 0; c < grid.cols; c += 1) {
    headerRow.push(columnLabel(c));
  }

  const matrixRows: string[][] = [headerRow];
  const tintRows: string[][] = [headerRow];

  for (let r = 0; r < grid.rows; r += 1) {
    const rowArr: string[] = [String(r + 1)];
    const tintArr: string[] = [String(r + 1)];
    for (let c = 0; c < grid.cols; c += 1) {
      const cell = cells[cellKey(r, c)];
      if (!cell) {
        rowArr.push('');
        tintArr.push('');
      } else {
        rowArr.push(cell.symbol || (cell.tintColor ? '[TINT]' : ''));
        tintArr.push(cell.tintColor ?? '');
      }
    }
    matrixRows.push(rowArr);
    tintRows.push(tintArr);
  }

  const stats = computeCellStatistics(cells, grid);
  const summaryRows: Array<Array<string | number>> = [
    ['Document Title', grid.title || 'Untitled Grid'],
    ['Subtitle', grid.subtitle || ''],
    ['Grid Size', `${grid.cols} columns × ${grid.rows} rows`],
    ['Total Cells', stats.totalCells],
    ['Stamped / Tinted Cells', stats.totalStamped],
    ['Freehand Strokes', doc.strokes.length],
    ['Text Notes', texts.length],
    ['Images', doc.images.length],
    [],
    ['Symbol Breakdown', 'Count'],
    ...stats.bySymbol.map((s) => [s.symbol, s.count]),
    [],
    ['Tint Color Breakdown', 'Count'],
    ...stats.byTint.map((t) => [t.tintColor, t.count]),
  ];

  if (texts.length > 0) {
    summaryRows.push([], ['Canvas Text Notes', 'Font', 'Position']);
    for (const t of texts) {
      summaryRows.push([t.text, t.fontFamily, `(${Math.round(t.x)}, ${Math.round(t.y)})`]);
    }
  }

  return { matrixRows, tintRows, summaryRows };
}

export function createDefaultDocument(preset: 'blank' | 'starter' = 'blank'): NotebookDocument {
  const base: NotebookDocument = {
    id: `doc-${Date.now()}`,
    version: 1,
    updatedAt: Date.now(),
    grid: normalizeGridConfig({
      cols: 20,
      rows: 28,
      cellSize: 28,
      cellHeight: 28,
      lineColor: '#1e293b',
      lineOpacity: 1,
      lineWidth: 1,
      paperColor: '#ffffff',
      showHeader: true,
      title: 'Motif Ulos',
      subtitle: 'Catatan Bebas & Grid X-O',
      showCoordinates: false,
    }),
    cells: {},
    strokes: [],
    texts: [],
    images: [],
  };

  if (preset === 'starter') {
    const starterCells: Record<string, CellData> = {};
    const marks: Array<[number, number, string, string, string | null]> = [
      [2, 2, 'X', '#dc2626', '#fecdd3'],
      [2, 3, 'X', '#dc2626', '#fecdd3'],
      [2, 4, 'O', '#2563eb', '#bae6fd'],
      [2, 5, '*', '#d97706', '#fde68a'],
      [3, 2, 'O', '#2563eb', '#bae6fd'],
      [3, 3, '*', '#d97706', '#fde68a'],
      [3, 4, 'X', '#dc2626', '#fecdd3'],
      [4, 2, '✓', '#059669', '#a7f3d0'],
      [4, 3, '✓', '#059669', '#a7f3d0'],
    ];
    for (const [r, c, symbol, symbolColor, tintColor] of marks) {
      starterCells[cellKey(r, c)] = {
        symbol,
        symbolColor,
        tintColor,
        tintOpacity: 0.55,
        symbolScale: 0.72,
      };
    }
    base.cells = starterCells;
    base.texts = [
      {
        id: 'txt-starter-1',
        x: 245,
        y: 162,
        width: 240,
        height: 68,
        text: 'Klik atau seret kotak untuk mengisi X, O, * dan tint warna.',
        fontSize: 15,
        fontFamily: 'hand',
        color: '#0f172a',
        bgColor: '#fef3c7',
        bgOpacity: 0.85,
        bold: false,
        italic: false,
        align: 'left',
      },
    ];
  }

  return base;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(0,0,0,${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
