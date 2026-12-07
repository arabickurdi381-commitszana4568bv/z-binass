export const MIN_ZOOM = 0.5;
export const MAX_ZOOM = 2.5;
export const ZOOM_STEP = 0.15;
export const MAX_DESKTOP_PAGE_WIDTH = 860;

export function clampZoom(scale: number): number {
  if (!Number.isFinite(scale)) {
    return 1;
  }
  const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, scale));
  return Math.round(clamped * 100) / 100;
}

export function stepZoomIn(currentScale: number): number {
  return clampZoom(currentScale + ZOOM_STEP);
}

export function stepZoomOut(currentScale: number): number {
  return clampZoom(currentScale - ZOOM_STEP);
}

export function formatZoomPercent(scale: number): string {
  return `${Math.round(clampZoom(scale) * 100)}%`;
}

export function computeFitWidthScale(
  containerWidth: number,
  pageBaseWidth: number,
  horizontalPadding = 32,
  maxPageWidth = MAX_DESKTOP_PAGE_WIDTH
): number {
  if (
    !Number.isFinite(containerWidth) ||
    !Number.isFinite(pageBaseWidth) ||
    containerWidth <= 0 ||
    pageBaseWidth <= 0
  ) {
    return 1;
  }
  const availableWidth = Math.max(240, containerWidth - horizontalPadding);
  const targetWidth = Math.min(availableWidth, maxPageWidth);
  return clampZoom(targetWidth / pageBaseWidth);
}

export function clampPageNumber(page: number, totalPages: number): number {
  if (!Number.isFinite(totalPages) || totalPages <= 0) {
    return 1;
  }
  if (!Number.isFinite(page)) {
    return 1;
  }
  return Math.min(Math.floor(totalPages), Math.max(1, Math.round(page)));
}

export interface PageBounds {
  pageNumber: number;
  top: number;
  bottom: number;
}

export function getActivePageFromBounds(
  pages: PageBounds[],
  viewportCenterY: number
): number {
  if (pages.length === 0) {
    return 1;
  }

  let closestPage = pages[0].pageNumber;
  let minDistance = Number.POSITIVE_INFINITY;

  for (const page of pages) {
    if (viewportCenterY >= page.top && viewportCenterY <= page.bottom) {
      return page.pageNumber;
    }
    const pageCenter = (page.top + page.bottom) / 2;
    const distance = Math.abs(viewportCenterY - pageCenter);
    if (distance < minDistance) {
      minDistance = distance;
      closestPage = page.pageNumber;
    }
  }

  return closestPage;
}
