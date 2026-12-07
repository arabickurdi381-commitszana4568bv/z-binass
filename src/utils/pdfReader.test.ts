import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampZoom,
  stepZoomIn,
  stepZoomOut,
  formatZoomPercent,
  computeFitWidthScale,
  clampPageNumber,
  getActivePageFromBounds,
} from './pdfReader';

test('clampZoom restricts zoom between MIN_ZOOM and MAX_ZOOM', () => {
  assert.equal(clampZoom(0.1), 0.5);
  assert.equal(clampZoom(4.0), 2.5);
  assert.equal(clampZoom(1.234), 1.23);
  assert.equal(clampZoom(Number.NaN), 1);
});

test('stepZoomIn and stepZoomOut increment and decrement within bounds', () => {
  assert.equal(stepZoomIn(1), 1.15);
  assert.equal(stepZoomOut(1), 0.85);
  assert.equal(stepZoomIn(2.45), 2.5);
  assert.equal(stepZoomOut(0.55), 0.5);
});

test('formatZoomPercent formats scale as rounded percentage', () => {
  assert.equal(formatZoomPercent(1), '100%');
  assert.equal(formatZoomPercent(1.15), '115%');
  assert.equal(formatZoomPercent(0.75), '75%');
});

test('computeFitWidthScale adapts cleanly to mobile and desktop widths', () => {
  // Mobile 390px container with 595pt PDF width -> fits within 358px
  const mobileScale = computeFitWidthScale(390, 595, 32);
  assert.equal(mobileScale, 0.6);

  // Desktop 1440px container caps rendered page width at MAX_DESKTOP_PAGE_WIDTH (860px)
  const desktopScale = computeFitWidthScale(1440, 595, 48);
  assert.equal(desktopScale, 1.45);
});

test('clampPageNumber clamps page to valid 1..totalPages range', () => {
  assert.equal(clampPageNumber(0, 5), 1);
  assert.equal(clampPageNumber(7, 5), 5);
  assert.equal(clampPageNumber(3, 5), 3);
  assert.equal(clampPageNumber(2, 0), 1);
});

test('getActivePageFromBounds returns page containing viewport center or nearest page', () => {
  const pages = [
    { pageNumber: 1, top: 0, bottom: 900 },
    { pageNumber: 2, top: 924, bottom: 1824 },
    { pageNumber: 3, top: 1848, bottom: 2748 },
  ];

  assert.equal(getActivePageFromBounds(pages, 300), 1);
  assert.equal(getActivePageFromBounds(pages, 1200), 2);
  assert.equal(getActivePageFromBounds(pages, 910), 1); // gap slightly closer to page 1 center (450 vs 1374)
  assert.equal(getActivePageFromBounds(pages, 2500), 3);
});
