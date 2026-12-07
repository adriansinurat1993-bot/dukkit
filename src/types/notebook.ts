export type ToolType =
  | 'select'
  | 'stamp'
  | 'pen'
  | 'highlighter'
  | 'line'
  | 'text'
  | 'image'
  | 'eraser'
  | 'pan';

export type FontChoice = 'sans' | 'serif' | 'mono' | 'hand';

export interface CellData {
  symbol: string; // e.g. 'X', 'O', '*', '✓', '★', '' (empty if tint-only)
  symbolColor: string;
  tintColor: string | null;
  tintOpacity: number; // 0.1 to 1
  symbolScale: number; // 0.5 to 1.0
}

export interface StampSettings {
  symbol: string;
  symbolColor: string;
  tintColor: string | null;
  tintOpacity: number;
  symbolScale: number;
  tintOnly: boolean;
}

export interface Point {
  x: number;
  y: number;
}

export interface Stroke {
  id: string;
  tool: 'pen' | 'highlighter' | 'line';
  color: string;
  width: number;
  opacity: number;
  points: Point[];
}

export interface TextItem {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  text: string;
  fontSize: number;
  fontFamily: FontChoice;
  color: string;
  bgColor: string | null;
  bgOpacity: number;
  bold: boolean;
  italic: boolean;
  align: 'left' | 'center' | 'right';
}

export interface ImageItem {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  src: string;
  name: string;
  opacity: number;
}

export type CenterAnchorMode = 'line' | 'cell';
export type CenterNumberPlacement = 'edge' | 'axis' | 'both';
export type CenterNumberStepMode = 'lines' | 'cells-zero';

export interface GridConfig {
  cols: number;
  rows: number;
  cellSize: number;
  cellHeight: number;
  lineColor: string;
  lineOpacity: number;
  lineWidth: number;
  paperColor: string;
  showHeader: boolean;
  title: string;
  subtitle: string;
  showCoordinates: boolean;
  centerAnchorMode: CenterAnchorMode;
  showVerticalCenter: boolean;
  verticalCenterLine: number;
  showHorizontalCenter: boolean;
  horizontalCenterLine: number;
  centerLineColor: string;
  centerLineWidth: number;
  showCenterNumbers: boolean;
  centerNumberPlacement: CenterNumberPlacement;
  centerNumberStepMode: CenterNumberStepMode;
  verticalAxisUpPositive: boolean;
}

export interface NotebookDocument {
  id: string;
  version: number;
  updatedAt: number;
  grid: GridConfig;
  cells: Record<string, CellData>;
  strokes: Stroke[];
  texts: TextItem[];
  images: ImageItem[];
}

export type SelectedObject =
  | { kind: 'text'; id: string }
  | { kind: 'image'; id: string }
  | null;

export interface PageGeometry {
  marginX: number;
  marginTop: number;
  marginBottom: number;
  headerHeight: number;
  coordGutter: number;
  gridX: number;
  gridY: number;
  gridWidth: number;
  gridHeight: number;
  pageWidth: number;
  pageHeight: number;
}
