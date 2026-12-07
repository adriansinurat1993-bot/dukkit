import type {
  CellData,
  FontChoice,
  ImageItem,
  NotebookDocument,
  PageGeometry,
  Point,
  Stroke,
  TextItem,
} from '../types/notebook';
import {
  columnLabel,
  computeCenterAxisLabels,
  getCellDimensions,
  getPageGeometry,
  hexToRgba,
  parseCellKey,
} from './gridLogic';

export function resolveFontFamily(choice: FontChoice): string {
  switch (choice) {
    case 'serif':
      return '"Lora", Georgia, serif';
    case 'mono':
      return '"JetBrains Mono", ui-monospace, monospace';
    case 'hand':
      return '"Caveat", cursive';
    case 'sans':
    default:
      return '"DM Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  }
}

export function drawSmoothStroke(ctx: CanvasRenderingContext2D, stroke: Stroke): void {
  const pts = stroke.points;
  if (pts.length === 0) return;

  ctx.save();
  ctx.globalAlpha = stroke.opacity;
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineWidth = stroke.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.tool === 'highlighter') {
    ctx.globalCompositeOperation = 'multiply';
  }

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, stroke.width / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (stroke.tool === 'line' && pts.length >= 2) {
    const start = pts[0];
    const end = pts[pts.length - 1];
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  if (pts.length === 2) {
    ctx.lineTo(pts[1].x, pts[1].y);
  } else {
    for (let i = 1; i < pts.length - 1; i += 1) {
      const midX = (pts[i].x + pts[i + 1].x) / 2;
      const midY = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawCellSymbol(
  ctx: CanvasRenderingContext2D,
  cell: CellData,
  cx: number,
  cy: number,
  cellWidth: number,
  cellHeight: number = cellWidth
): void {
  if (!cell.symbol) return;

  ctx.save();
  ctx.strokeStyle = cell.symbolColor;
  ctx.fillStyle = cell.symbolColor;
  const baseSize = Math.min(cellWidth, cellHeight);
  const radius = (baseSize * cell.symbolScale) / 2;
  const lineWidth = Math.max(1.8, baseSize * 0.085);
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const sym = cell.symbol;
  if (sym === 'X') {
    const d = radius * 0.72;
    ctx.beginPath();
    ctx.moveTo(cx - d, cy - d);
    ctx.lineTo(cx + d, cy + d);
    ctx.moveTo(cx + d, cy - d);
    ctx.lineTo(cx - d, cy + d);
    ctx.stroke();
  } else if (sym === 'O') {
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.72, 0, Math.PI * 2);
    ctx.stroke();
  } else if (sym === '*') {
    const d = radius * 0.78;
    const diag = d * 0.72;
    ctx.beginPath();
    ctx.moveTo(cx, cy - d);
    ctx.lineTo(cx, cy + d);
    ctx.moveTo(cx - diag, cy - diag * 0.72);
    ctx.lineTo(cx + diag, cy + diag * 0.72);
    ctx.moveTo(cx + diag, cy - diag * 0.72);
    ctx.lineTo(cx - diag, cy + diag * 0.72);
    ctx.stroke();
  } else if (sym === '✓') {
    const r = radius * 0.76;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.72, cy + r * 0.05);
    ctx.lineTo(cx - r * 0.16, cy + r * 0.62);
    ctx.lineTo(cx + r * 0.78, cy - r * 0.52);
    ctx.stroke();
  } else if (sym === '+') {
    const d = radius * 0.72;
    ctx.beginPath();
    ctx.moveTo(cx - d, cy);
    ctx.lineTo(cx + d, cy);
    ctx.moveTo(cx, cy - d);
    ctx.lineTo(cx, cy + d);
    ctx.stroke();
  } else if (sym === '●') {
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
  } else if (sym === '■') {
    const s = radius * 1.15;
    ctx.fillRect(cx - s / 2, cy - s / 2, s, s);
  } else if (sym === '▲') {
    const r = radius * 0.75;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx + r * 0.88, cy + r * 0.7);
    ctx.lineTo(cx - r * 0.88, cy + r * 0.7);
    ctx.closePath();
    ctx.fill();
  } else {
    // Fallback crisp glyph rendering for ★, ♥, or custom character/emoji
    const fontSize = Math.round(baseSize * cell.symbolScale * 0.92);
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sym, cx, cy + 1);
  }

  ctx.restore();
}

export function drawGridAndCells(
  ctx: CanvasRenderingContext2D,
  doc: NotebookDocument,
  geo: PageGeometry,
  hoverCell: { row: number; col: number } | null = null
): void {
  const { grid, cells } = doc;
  const { cellWidth, cellHeight } = getCellDimensions(grid);

  // 1. Paper background
  ctx.save();
  ctx.fillStyle = grid.paperColor;
  ctx.fillRect(0, 0, geo.pageWidth, geo.pageHeight);
  ctx.restore();

  // 1b. Center-box reference wash (when centerAnchorMode === 'cell')
  if (
    grid.centerAnchorMode === 'cell' &&
    (grid.showVerticalCenter || grid.showHorizontalCenter)
  ) {
    ctx.save();
    ctx.fillStyle = hexToRgba(grid.centerLineColor, 0.08);
    if (grid.showVerticalCenter) {
      const c = Math.max(0, Math.min(grid.cols - 1, grid.verticalCenterLine));
      ctx.fillRect(
        geo.gridX + c * cellWidth,
        geo.gridY,
        cellWidth,
        geo.gridHeight
      );
    }
    if (grid.showHorizontalCenter) {
      const r = Math.max(0, Math.min(grid.rows - 1, grid.horizontalCenterLine));
      ctx.fillRect(
        geo.gridX,
        geo.gridY + r * cellHeight,
        geo.gridWidth,
        cellHeight
      );
    }
    ctx.restore();
  }

  // 2. Cell background tints
  for (const [key, cell] of Object.entries(cells)) {
    if (!cell.tintColor) continue;
    const parsed = parseCellKey(key);
    if (!parsed) continue;
    const { row, col } = parsed;
    if (row < 0 || row >= grid.rows || col < 0 || col >= grid.cols) continue;
    const x = geo.gridX + col * cellWidth;
    const y = geo.gridY + row * cellHeight;
    ctx.save();
    ctx.fillStyle = hexToRgba(cell.tintColor, cell.tintOpacity);
    ctx.fillRect(x, y, cellWidth, cellHeight);
    ctx.restore();
  }

  // 3. Hover cell preview highlight
  if (hoverCell) {
    const hx = geo.gridX + hoverCell.col * cellWidth;
    const hy = geo.gridY + hoverCell.row * cellHeight;
    ctx.save();
    ctx.fillStyle = 'rgba(79, 70, 229, 0.08)';
    ctx.fillRect(hx, hy, cellWidth, cellHeight);
    ctx.strokeStyle = 'rgba(79, 70, 229, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(hx + 0.75, hy + 0.75, cellWidth - 1.5, cellHeight - 1.5);
    ctx.restore();
  }

  // 4. Coordinate labels (optional)
  if (grid.showCoordinates) {
    ctx.save();
    ctx.fillStyle = '#64748b';
    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let c = 0; c < grid.cols; c += 1) {
      const cx = geo.gridX + c * cellWidth + cellWidth / 2;
      ctx.fillText(columnLabel(c), cx, geo.gridY - 11);
    }
    ctx.textAlign = 'right';
    for (let r = 0; r < grid.rows; r += 1) {
      const cy = geo.gridY + r * cellHeight + cellHeight / 2;
      ctx.fillText(String(r + 1), geo.gridX - 7, cy);
    }
    ctx.restore();
  }

  // 5. Crisp grid lines (with configurable opacity)
  if (grid.lineOpacity > 0) {
    ctx.save();
    ctx.strokeStyle = hexToRgba(grid.lineColor, grid.lineOpacity);
    ctx.lineWidth = grid.lineWidth;
    ctx.beginPath();
    for (let c = 0; c <= grid.cols; c += 1) {
      const x = Math.round(geo.gridX + c * cellWidth) + 0.5;
      ctx.moveTo(x, geo.gridY);
      ctx.lineTo(x, geo.gridY + geo.gridHeight);
    }
    for (let r = 0; r <= grid.rows; r += 1) {
      const y = Math.round(geo.gridY + r * cellHeight) + 0.5;
      ctx.moveTo(geo.gridX, y);
      ctx.lineTo(geo.gridX + geo.gridWidth, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 5b. Vertical & Horizontal Center Lines (Garis Tengah)
  if (grid.showVerticalCenter || grid.showHorizontalCenter) {
    ctx.save();
    ctx.strokeStyle = grid.centerLineColor;
    ctx.lineWidth = grid.centerLineWidth;
    ctx.beginPath();
    if (grid.centerAnchorMode === 'cell') {
      if (grid.showVerticalCenter) {
        const c = Math.max(0, Math.min(grid.cols - 1, grid.verticalCenterLine));
        const vx1 = Math.round(geo.gridX + c * cellWidth) + 0.5;
        const vx2 = Math.round(geo.gridX + (c + 1) * cellWidth) + 0.5;
        ctx.moveTo(vx1, geo.gridY);
        ctx.lineTo(vx1, geo.gridY + geo.gridHeight);
        ctx.moveTo(vx2, geo.gridY);
        ctx.lineTo(vx2, geo.gridY + geo.gridHeight);
      }
      if (grid.showHorizontalCenter) {
        const r = Math.max(0, Math.min(grid.rows - 1, grid.horizontalCenterLine));
        const hy1 = Math.round(geo.gridY + r * cellHeight) + 0.5;
        const hy2 = Math.round(geo.gridY + (r + 1) * cellHeight) + 0.5;
        ctx.moveTo(geo.gridX, hy1);
        ctx.lineTo(geo.gridX + geo.gridWidth, hy1);
        ctx.moveTo(geo.gridX, hy2);
        ctx.lineTo(geo.gridX + geo.gridWidth, hy2);
      }
    } else {
      if (grid.showVerticalCenter) {
        const vx = Math.round(geo.gridX + grid.verticalCenterLine * cellWidth) + 0.5;
        ctx.moveTo(vx, geo.gridY);
        ctx.lineTo(vx, geo.gridY + geo.gridHeight);
      }
      if (grid.showHorizontalCenter) {
        const hy = Math.round(geo.gridY + grid.horizontalCenterLine * cellHeight) + 0.5;
        ctx.moveTo(geo.gridX, hy);
        ctx.lineTo(geo.gridX + geo.gridWidth, hy);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  // 5c. Center-Line Axis Numbers (0, 1, 2, 3... and 0, -1, -2, -3...)
  if ((grid.showVerticalCenter || grid.showHorizontalCenter) && grid.showCenterNumbers) {
    const { horizontalTicks, verticalTicks } = computeCenterAxisLabels(grid);
    const drawEdge =
      grid.centerNumberPlacement === 'edge' || grid.centerNumberPlacement === 'both';
    const drawAxis =
      grid.centerNumberPlacement === 'axis' || grid.centerNumberPlacement === 'both';

    const drawTickText = (
      text: string,
      x: number,
      y: number,
      isZero: boolean,
      align: CanvasTextAlign,
      withHalo: boolean
    ) => {
      ctx.font = `${isZero ? '700' : '500'} 10px "JetBrains Mono", monospace`;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      if (withHalo) {
        ctx.strokeStyle = hexToRgba(grid.paperColor, 0.92);
        ctx.lineWidth = 3.5;
        ctx.lineJoin = 'round';
        ctx.strokeText(text, x, y);
      }
      ctx.fillStyle = isZero ? grid.centerLineColor : '#334155';
      ctx.fillText(text, x, y);
    };

    ctx.save();

    if (drawEdge) {
      const hEdgeY = grid.showCoordinates
        ? geo.gridY + geo.gridHeight + 13
        : geo.gridY - 12;
      for (const tick of horizontalTicks) {
        drawTickText(tick.label, geo.gridX + tick.offsetPx, hEdgeY, tick.isZero, 'center', false);
      }

      const vEdgeX = grid.showCoordinates
        ? geo.gridX + geo.gridWidth + 7
        : geo.gridX - 7;
      const vAlign: CanvasTextAlign = grid.showCoordinates ? 'left' : 'right';
      for (const tick of verticalTicks) {
        drawTickText(tick.label, vEdgeX, geo.gridY + tick.offsetPx, tick.isZero, vAlign, false);
      }
    }

    if (drawAxis) {
      if (grid.centerAnchorMode === 'cell') {
        const centerRow = Math.max(0, Math.min(grid.rows - 1, grid.horizontalCenterLine));
        const centerCol = Math.max(0, Math.min(grid.cols - 1, grid.verticalCenterLine));
        const axisY =
          geo.gridY +
          (grid.showHorizontalCenter ? centerRow + 0.5 : Math.floor(grid.rows / 2) + 0.5) *
            cellHeight;
        for (const tick of horizontalTicks) {
          if (tick.isZero && grid.showHorizontalCenter && grid.showVerticalCenter) continue;
          drawTickText(tick.label, geo.gridX + tick.offsetPx, axisY, tick.isZero, 'center', true);
        }

        const axisX =
          geo.gridX +
          (grid.showVerticalCenter ? centerCol + 0.5 : Math.floor(grid.cols / 2) + 0.5) *
            cellWidth;
        for (const tick of verticalTicks) {
          drawTickText(tick.label, axisX, geo.gridY + tick.offsetPx, tick.isZero, 'center', true);
        }
      } else {
        const axisY =
          (grid.showHorizontalCenter
            ? geo.gridY + grid.horizontalCenterLine * cellHeight
            : geo.gridY + Math.floor(grid.rows / 2) * cellHeight) + 11;
        for (const tick of horizontalTicks) {
          if (tick.isZero && grid.showHorizontalCenter && grid.showVerticalCenter) continue;
          drawTickText(tick.label, geo.gridX + tick.offsetPx, axisY, tick.isZero, 'center', true);
        }

        const axisX =
          (grid.showVerticalCenter
            ? geo.gridX + grid.verticalCenterLine * cellWidth
            : geo.gridX + Math.floor(grid.cols / 2) * cellWidth) - 6;
        for (const tick of verticalTicks) {
          drawTickText(tick.label, axisX, geo.gridY + tick.offsetPx, tick.isZero, 'right', true);
        }
      }
    }

    ctx.restore();
  }

  // 6. Cell symbols (X, O, *, etc.)
  for (const [key, cell] of Object.entries(cells)) {
    if (!cell.symbol) continue;
    const parsed = parseCellKey(key);
    if (!parsed) continue;
    const { row, col } = parsed;
    if (row < 0 || row >= grid.rows || col < 0 || col >= grid.cols) continue;
    const cx = geo.gridX + col * cellWidth + cellWidth / 2;
    const cy = geo.gridY + row * cellHeight + cellHeight / 2;
    drawCellSymbol(ctx, cell, cx, cy, cellWidth, cellHeight);
  }
}

export function drawDocumentHeader(
  ctx: CanvasRenderingContext2D,
  doc: NotebookDocument,
  geo: PageGeometry
): void {
  if (!doc.grid.showHeader) return;
  const centerX = geo.pageWidth / 2;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (doc.grid.subtitle) {
    ctx.fillStyle = '#475569';
    ctx.font = '600 12px "DM Sans", sans-serif';
    ctx.fillText(doc.grid.subtitle, centerX, geo.marginTop + 14);
  }

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 26px "Lora", Georgia, serif';
  ctx.fillText(doc.grid.title || 'Motif Ulos', centerX, geo.marginTop + 42);
  ctx.restore();
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  item: TextItem
): void {
  ctx.save();
  if (item.bgColor) {
    ctx.fillStyle = hexToRgba(item.bgColor, item.bgOpacity);
    ctx.beginPath();
    ctx.roundRect(item.x, item.y, item.width, item.height, 6);
    ctx.fill();
  }

  const padding = 8;
  const maxWidth = Math.max(20, item.width - padding * 2);
  const weight = item.bold ? '700' : '400';
  const style = item.italic ? 'italic' : 'normal';
  ctx.font = `${style} ${weight} ${item.fontSize}px ${resolveFontFamily(item.fontFamily)}`;
  ctx.fillStyle = item.color;
  ctx.textBaseline = 'top';
  ctx.textAlign = item.align;

  const lineHeight = item.fontSize * 1.35;
  const paragraphs = (item.text || '').split('\n');
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    const words = para.split(' ');
    let current = '';
    for (const word of words) {
      const testLine = current ? `${current} ${word}` : word;
      if (ctx.measureText(testLine).width <= maxWidth) {
        current = testLine;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
  }

  let drawX = item.x + padding;
  if (item.align === 'center') drawX = item.x + item.width / 2;
  if (item.align === 'right') drawX = item.x + item.width - padding;

  lines.forEach((line, idx) => {
    const drawY = item.y + padding + idx * lineHeight;
    if (drawY + lineHeight <= item.y + item.height + 6) {
      ctx.fillText(line, drawX, drawY);
    }
  });
  ctx.restore();
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export async function renderFullDocumentToCanvas(
  doc: NotebookDocument,
  scale = 2
): Promise<HTMLCanvasElement> {
  const geo = getPageGeometry(doc.grid);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(geo.pageWidth * scale);
  canvas.height = Math.round(geo.pageHeight * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to create 2D export context');
  }

  ctx.scale(scale, scale);

  // Base paper, tints, grid lines, and symbols
  drawGridAndCells(ctx, doc, geo, null);
  drawDocumentHeader(ctx, doc, geo);

  // Images layer (drawn under strokes so annotations on images stay visible)
  for (const imgItem of doc.images) {
    try {
      const imgEl = await loadImageElement(imgItem.src);
      ctx.save();
      ctx.globalAlpha = imgItem.opacity;
      ctx.drawImage(imgEl, imgItem.x, imgItem.y, imgItem.width, imgItem.height);
      ctx.restore();
    } catch {
      // Skip unreadable image silently during export
    }
  }

  // Freehand, highlighter, and straight-line strokes
  for (const stroke of doc.strokes) {
    drawSmoothStroke(ctx, stroke);
  }

  // Text notes layer
  for (const textItem of doc.texts) {
    drawWrappedText(ctx, textItem);
  }

  return canvas;
}

export function renderLiveDrawingLayer(
  ctx: CanvasRenderingContext2D,
  doc: NotebookDocument,
  activeStroke: Stroke | null,
  hoverCell: { row: number; col: number } | null,
  dpr: number
): void {
  const geo = getPageGeometry(doc.grid);
  ctx.save();
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, geo.pageWidth, geo.pageHeight);

  drawGridAndCells(ctx, doc, geo, hoverCell);

  // Note: Images and Text boxes are rendered as interactive DOM layers in the live workspace,
  // while strokes are rendered here above the grid!
  for (const stroke of doc.strokes) {
    drawSmoothStroke(ctx, stroke);
  }
  if (activeStroke) {
    drawSmoothStroke(ctx, activeStroke);
  }

  ctx.restore();
}

export function getStrokePreviewPoint(p: Point): Point {
  return { x: p.x, y: p.y };
}
