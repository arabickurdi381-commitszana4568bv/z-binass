import { ChevronDown, ChevronUp, Maximize2, Minus, Plus } from 'lucide-react';
import { MAX_ZOOM, MIN_ZOOM, formatZoomPercent } from '../utils/pdfReader';

interface PdfToolbarProps {
  title: string;
  currentPage: number;
  totalPages: number;
  scale: number;
  isFitWidth: boolean;
  onPrevPage: () => void;
  onNextPage: () => void;
  onSelectPage: (page: number) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitWidth: () => void;
}

export function PdfToolbar({
  title,
  currentPage,
  totalPages,
  scale,
  isFitWidth,
  onPrevPage,
  onNextPage,
  onSelectPage,
  onZoomIn,
  onZoomOut,
  onFitWidth,
}: PdfToolbarProps) {
  const progressPercent = totalPages > 0 ? (currentPage / totalPages) * 100 : 0;

  return (
    <header className="sticky top-0 z-30 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#DDD6CC]">
      <div className="max-w-6xl mx-auto h-13 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-8">
        {/* Zone 1: Single-line document title (hidden on extra-narrow phones to preserve control ergonomics) */}
        <h1 className="hidden sm:block text-sm font-semibold text-[#1F2A2C] whitespace-nowrap truncate max-w-[260px]">
          {title}
        </h1>

        {/* Zone 2: Page navigation controls */}
        <nav
          aria-label="گەڕان لە نێوان لاپەڕەکان"
          className="flex items-center gap-1 shrink-0"
        >
          <button
            type="button"
            onClick={onPrevPage}
            disabled={currentPage <= 1}
            aria-label="لاپەڕەی پێشوو"
            className="inline-flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-md text-[#2E3E40] hover:bg-[#EAE4DC] disabled:opacity-35 disabled:pointer-events-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E3E40]"
          >
            <ChevronUp className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1 px-1.5 text-sm font-medium text-[#1F2A2C] tabular-nums whitespace-nowrap shrink-0">
            <label htmlFor="page-jump-select" className="sr-only">
              هەڵبژاردنی لاپەڕە
            </label>
            <select
              id="page-jump-select"
              aria-label="هەڵبژاردنی لاپەڕە"
              value={currentPage}
              onChange={(e) => onSelectPage(Number(e.target.value))}
              className="bg-transparent text-center font-semibold text-[#1F2A2C] cursor-pointer rounded px-1 py-1 hover:bg-[#EAE4DC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E3E40]"
            >
              {Array.from({ length: totalPages }, (_, index) => {
                const page = index + 1;
                return (
                  <option key={page} value={page}>
                    {page}
                  </option>
                );
              })}
            </select>
            <span className="text-[#6B7274]" aria-hidden="true">
              /
            </span>
            <span className="text-[#6B7274]">{totalPages}</span>
          </div>

          <button
            type="button"
            onClick={onNextPage}
            disabled={currentPage >= totalPages}
            aria-label="لاپەڕەی دواتر"
            className="inline-flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-md text-[#2E3E40] hover:bg-[#EAE4DC] disabled:opacity-35 disabled:pointer-events-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E3E40]"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
        </nav>

        {/* Zone 3: Zoom & fit controls */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onZoomOut}
            disabled={scale <= MIN_ZOOM}
            aria-label="بچووککردنەوە"
            className="inline-flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-md text-[#2E3E40] hover:bg-[#EAE4DC] disabled:opacity-35 disabled:pointer-events-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E3E40]"
          >
            <Minus className="w-4 h-4" />
          </button>

          <span
            data-testid="zoom-readout"
            dir="ltr"
            className="min-w-[48px] text-center text-xs sm:text-sm font-medium text-[#1F2A2C] tabular-nums whitespace-nowrap shrink-0 select-none"
          >
            {formatZoomPercent(scale)}
          </span>

          <button
            type="button"
            onClick={onZoomIn}
            disabled={scale >= MAX_ZOOM}
            aria-label="گەورەکردن"
            className="inline-flex items-center justify-center w-10 h-10 sm:w-9 sm:h-9 rounded-md text-[#2E3E40] hover:bg-[#EAE4DC] disabled:opacity-35 disabled:pointer-events-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E3E40]"
          >
            <Plus className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onFitWidth}
            aria-label="گونجاندن لەگەڵ شاشە"
            aria-pressed={isFitWidth}
            className={`inline-flex items-center justify-center gap-1.5 h-10 sm:h-9 px-2.5 sm:px-3 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E3E40] ${
              isFitWidth
                ? 'bg-[#2E3E40] text-white'
                : 'text-[#2E3E40] hover:bg-[#EAE4DC]'
            }`}
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">گونجاندن</span>
          </button>
        </div>
      </div>

      {/* Subtle reading progress indicator */}
      <div className="h-[2px] w-full bg-[#E6E0D6]" aria-hidden="true">
        <div
          className="h-full bg-[#C89B7B] transition-[width] duration-200 ease-out"
          style={{ width: `${progressPercent}%` }}
        />
      </div>
    </header>
  );
}
