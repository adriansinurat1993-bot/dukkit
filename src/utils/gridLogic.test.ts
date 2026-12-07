import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyStampToCells,
  buildSheetData,
  cellKey,
  columnLabel,
  computeCellStatistics,
  computeCenterAxisLabels,
  createDefaultDocument,
  getPageGeometry,
  hitTestStroke,
  normalizeGridConfig,
  pointToCell,
} from './gridLogic';
import type { CellData, StampSettings, Stroke } from '../types/notebook';

const defaultStamp: StampSettings = {
  symbol: 'X',
  symbolColor: '#dc2626',
  tintColor: '#fecdd3',
  tintOpacity: 0.6,
  symbolScale: 0.72,
  tintOnly: false,
};

test('pointToCell maps page coordinates accurately to grid rows and columns', () => {
  const doc = createDefaultDocument('blank');
  const geo = getPageGeometry(doc.grid);

  // Inside first cell (row 0, col 0)
  assert.deepEqual(pointToCell(geo.gridX + 5, geo.gridY + 5, doc.grid), { row: 0, col: 0 });

  // Inside last cell (row 27, col 19)
  assert.deepEqual(
    pointToCell(geo.gridX + geo.gridWidth - 2, geo.gridY + geo.gridHeight - 2, doc.grid),
    { row: 27, col: 19 }
  );

  // Outside grid margin
  assert.equal(pointToCell(geo.gridX - 1, geo.gridY + 5, doc.grid), null);
  assert.equal(pointToCell(geo.gridX + geo.gridWidth + 1, geo.gridY + 5, doc.grid), null);
});

test('applyStampToCells sets, toggles, and clears cells deterministically', () => {
  let cells: Record<string, CellData> = {};
  cells = applyStampToCells(cells, 3, 4, defaultStamp, 'set');
  assert.equal(cells[cellKey(3, 4)].symbol, 'X');
  assert.equal(cells[cellKey(3, 4)].tintColor, '#fecdd3');

  // Toggle same stamp removes it
  const toggledOff = applyStampToCells(cells, 3, 4, defaultStamp, 'toggle');
  assert.equal(toggledOff[cellKey(3, 4)], undefined);

  // Different stamp overwrites in toggle mode
  const starStamp: StampSettings = { ...defaultStamp, symbol: '*', tintColor: '#fde68a' };
  const overwritten = applyStampToCells(cells, 3, 4, starStamp, 'toggle');
  assert.equal(overwritten[cellKey(3, 4)].symbol, '*');
  assert.equal(overwritten[cellKey(3, 4)].tintColor, '#fde68a');

  // Clear mode removes cell
  const cleared = applyStampToCells(overwritten, 3, 4, starStamp, 'clear');
  assert.equal(cleared[cellKey(3, 4)], undefined);
});

test('computeCellStatistics counts symbols and tint colors within grid bounds', () => {
  const doc = createDefaultDocument('blank');
  let cells = {};
  cells = applyStampToCells(cells, 0, 0, defaultStamp, 'set');
  cells = applyStampToCells(cells, 0, 1, defaultStamp, 'set');
  cells = applyStampToCells(
    cells,
    1,
    1,
    { ...defaultStamp, symbol: 'O', tintColor: '#bae6fd' },
    'set'
  );
  cells = applyStampToCells(
    cells,
    2,
    2,
    { ...defaultStamp, symbol: '*', tintColor: null, tintOnly: false },
    'set'
  );

  const stats = computeCellStatistics(cells, doc.grid);
  assert.equal(stats.totalStamped, 4);
  assert.equal(stats.totalCells, 20 * 28);
  assert.deepEqual(stats.bySymbol, [
    { symbol: 'X', count: 2 },
    { symbol: '*', count: 1 },
    { symbol: 'O', count: 1 },
  ]);
  assert.deepEqual(stats.byTint, [
    { tintColor: '#fecdd3', count: 2 },
    { tintColor: '#bae6fd', count: 1 },
  ]);
});

test('hitTestStroke detects eraser intersections with stroke segments', () => {
  const stroke: Stroke = {
    id: 's1',
    tool: 'pen',
    color: '#000',
    width: 4,
    opacity: 1,
    points: [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
    ],
  };

  assert.equal(hitTestStroke(stroke, 150, 105, 8), true);
  assert.equal(hitTestStroke(stroke, 150, 130, 8), false);
});

test('buildSheetData produces accurate matrix and summary rows for spreadsheet export', () => {
  const doc = createDefaultDocument('starter');
  doc.grid.title = 'Peta Hogwart';
  const sheet = buildSheetData(doc);

  assert.equal(columnLabel(0), 'A');
  assert.equal(columnLabel(19), 'T');
  assert.equal(sheet.matrixRows.length, doc.grid.rows + 1);
  assert.equal(sheet.matrixRows[0].length, doc.grid.cols + 1);
  // Row 2 col 2 -> matrixRows[3][3] (1 header row, 0-based -> index 3; 1 label col -> index 3)
  assert.equal(sheet.matrixRows[3][3], 'X');
  assert.equal(sheet.matrixRows[3][5], 'O');
  assert.equal(sheet.matrixRows[3][6], '*');
  assert.equal(sheet.summaryRows[0][1], 'Peta Hogwart');
});

test('normalizeGridConfig fills missing legacy fields with defaults', () => {
  const normalized = normalizeGridConfig({ cols: 10, rows: 12, cellSize: 30 });
  assert.equal(normalized.lineOpacity, 1);
  assert.equal(normalized.showVerticalCenter, false);
  assert.equal(normalized.verticalCenterLine, 5);
  assert.equal(normalized.horizontalCenterLine, 6);
});

test('computeCenterAxisLabels generates 0,1,2,3 right and 0,-1,-2,-3 left in both modes', () => {
  const gridLines = normalizeGridConfig({
    cols: 6,
    rows: 4,
    cellSize: 20,
    showVerticalCenter: true,
    verticalCenterLine: 3,
    showHorizontalCenter: true,
    horizontalCenterLine: 2,
    showCenterNumbers: true,
    centerNumberStepMode: 'lines',
    verticalAxisUpPositive: true,
  });

  const lineTicks = computeCenterAxisLabels(gridLines);
  assert.deepEqual(
    lineTicks.horizontalTicks.map((t) => t.label),
    ['-3', '-2', '-1', '0', '1', '2', '3']
  );
  assert.deepEqual(
    lineTicks.verticalTicks.map((t) => t.label),
    ['2', '1', '0', '-1', '-2']
  );

  const gridBoxes = normalizeGridConfig({
    ...gridLines,
    centerNumberStepMode: 'cells-zero',
  });
  const boxTicks = computeCenterAxisLabels(gridBoxes);
  assert.deepEqual(
    boxTicks.horizontalTicks.map((t) => t.label),
    ['-2', '-1', '0', '0', '1', '2']
  );
  assert.deepEqual(
    boxTicks.verticalTicks.map((t) => t.label),
    ['1', '0', '0', '-1']
  );
});

test('computeCenterAxisLabels supports box as center reference (cell anchor mode)', () => {
  const gridCellCenter = normalizeGridConfig({
    cols: 5,
    rows: 5,
    cellSize: 24,
    centerAnchorMode: 'cell',
    showVerticalCenter: true,
    verticalCenterLine: 2,
    showHorizontalCenter: true,
    horizontalCenterLine: 2,
    showCenterNumbers: true,
    verticalAxisUpPositive: true,
  });

  const ticks = computeCenterAxisLabels(gridCellCenter);
  assert.deepEqual(
    ticks.horizontalTicks.map((t) => t.label),
    ['-2', '-1', '0', '1', '2']
  );
  assert.deepEqual(
    ticks.horizontalTicks.map((t) => t.offsetPx),
    [12, 36, 60, 84, 108]
  );
  assert.deepEqual(
    ticks.verticalTicks.map((t) => t.label),
    ['2', '1', '0', '-1', '-2']
  );
});

test('portrait rectangular cells (cellHeight > cellSize) compute geometry, hit-testing, and ticks accurately', () => {
  const legacyNormalized = normalizeGridConfig({ cols: 10, rows: 12, cellSize: 28 });
  assert.equal(legacyNormalized.cellHeight, 28);

  const portraitGrid = normalizeGridConfig({
    cols: 10,
    rows: 12,
    cellSize: 24,
    cellHeight: 40,
    showVerticalCenter: true,
    verticalCenterLine: 5,
    showHorizontalCenter: true,
    horizontalCenterLine: 6,
  });
  assert.equal(portraitGrid.cellHeight, 40);

  const geo = getPageGeometry(portraitGrid);
  assert.equal(geo.gridWidth, 240);
  assert.equal(geo.gridHeight, 480);

  // Inside row 2 (y offset 80..120), col 1 (x offset 24..48)
  assert.deepEqual(pointToCell(geo.gridX + 30, geo.gridY + 95, portraitGrid), {
    row: 2,
    col: 1,
  });

  // Bottom-most row (row 11) near bottom of taller portrait grid
  assert.deepEqual(
    pointToCell(geo.gridX + 230, geo.gridY + 475, portraitGrid),
    { row: 11, col: 9 }
  );

  const ticks = computeCenterAxisLabels(portraitGrid);
  assert.equal(ticks.horizontalTicks[1].offsetPx, 24);
  assert.equal(ticks.verticalTicks[1].offsetPx, 40);
});



