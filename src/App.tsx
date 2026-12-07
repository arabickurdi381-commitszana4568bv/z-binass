import { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PdfPageCanvas } from './components/PdfPageCanvas';
import { PdfToolbar } from './components/PdfToolbar';
import {
  clampPageNumber,
  computeFitWidthScale,
  getActivePageFromBounds,
  stepZoomIn,
  stepZoomOut,
  type PageBounds,
} from './utils/pdfReader';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const PDF_URL = '/assets/aistudio/AI_Course_-_Binaas_Vision_fedf190c.pdf';
const DOCUMENT_TITLE = 'خولا ژیرییا دەستکرد (AI) — Binaas Vision';

export default function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<Map<number, HTMLElement>>(new Map());

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [totalPages, setTotalPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [basePageWidth, setBasePageWidth] = useState(595);
  const [scale, setScale] = useState(1);
  const [isFitWidth, setIsFitWidth] = useState(true);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retryToken, setRetryToken] = useState(0);

  const registerPageRef = useCallback((pageNumber: number, el: HTMLElement | null) => {
    if (el) {
      pageRefs.current.set(pageNumber, el);
    } else {
      pageRefs.current.delete(pageNumber);
    }
  }, []);

  const applyFitWidth = useCallback(
    (docPageWidth: number) => {
      const containerWidth = containerRef.current?.clientWidth ?? window.innerWidth;
      const horizontalPadding = window.innerWidth < 640 ? 24 : 48;
      const fitScale = computeFitWidthScale(containerWidth, docPageWidth, horizontalPadding);
      setScale(fitScale);
      setIsFitWidth(true);
    },
    []
  );

  // Load PDF document once (or on manual retry)
  useEffect(() => {
    let cancelled = false;
    let loadingTask: ReturnType<typeof pdfjsLib.getDocument> | null = null;

    async function loadDocument() {
      setStatus('loading');
      try {
        loadingTask = pdfjsLib.getDocument({
          url: PDF_URL,
          disableFontFace: true,
          useSystemFonts: false,
        });
        const loadedDoc = await loadingTask.promise;
        if (cancelled) {
          await loadingTask.destroy();
          return;
        }

        const firstPage = await loadedDoc.getPage(1);
        if (cancelled) {
          await loadingTask.destroy();
          return;
        }

        const unscaledViewport = firstPage.getViewport({ scale: 1 });
        setBasePageWidth(unscaledViewport.width);
        setPdfDoc(loadedDoc);
        setTotalPages(loadedDoc.numPages);
        setCurrentPage(1);
        applyFitWidth(unscaledViewport.width);
        setStatus('ready');
      } catch {
        if (!cancelled) {
          setStatus('error');
        }
      }
    }

    loadDocument();

    return () => {
      cancelled = true;
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
    };
  }, [retryToken, applyFitWidth]);

  // Keep fit-to-width responsive on viewport resize if user hasn't chosen a custom zoom
  useEffect(() => {
    if (!isFitWidth || status !== 'ready') return;

    const handleResize = () => {
      applyFitWidth(basePageWidth);
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isFitWidth, status, basePageWidth, applyFitWidth]);

  // Track active page while scrolling
  useEffect(() => {
    if (status !== 'ready' || totalPages === 0) return;

    let rafId = 0;

    const updateActivePage = () => {
      const bounds: PageBounds[] = [];
      pageRefs.current.forEach((el, pageNumber) => {
        const rect = el.getBoundingClientRect();
        bounds.push({
          pageNumber,
          top: rect.top,
          bottom: rect.bottom,
        });
      });
      bounds.sort((a, b) => a.pageNumber - b.pageNumber);

      if (bounds.length > 0) {
        const viewportCenter = window.innerHeight * 0.42;
        const active = getActivePageFromBounds(bounds, viewportCenter);
        setCurrentPage(active);
      }
    };

    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateActivePage);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [status, totalPages]);

  const scrollToPage = useCallback(
    (targetPage: number) => {
      const clamped = clampPageNumber(targetPage, totalPages);
      setCurrentPage(clamped);
      const targetEl = pageRefs.current.get(clamped);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    },
    [totalPages]
  );

  const handleZoomIn = useCallback(() => {
    setIsFitWidth(false);
    setScale((prev) => stepZoomIn(prev));
  }, []);

  const handleZoomOut = useCallback(() => {
    setIsFitWidth(false);
    setScale((prev) => stepZoomOut(prev));
  }, []);

  const handleFitWidth = useCallback(() => {
    applyFitWidth(basePageWidth);
  }, [applyFitWidth, basePageWidth]);

  // Keyboard shortcuts for reading comfort
  useEffect(() => {
    if (status !== 'ready') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) {
        return;
      }
      if (e.key === 'PageDown') {
        e.preventDefault();
        scrollToPage(currentPage + 1);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        scrollToPage(currentPage - 1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === '-') {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        handleFitWidth();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, currentPage, scrollToPage, handleZoomIn, handleZoomOut, handleFitWidth]);

  return (
    <div
      className="min-h-screen flex flex-col bg-[#F4F1EC] text-[#1F2A2C]"
      data-status={status}
      data-current-page={currentPage}
      data-total-pages={totalPages}
    >
      <PdfToolbar
        title={DOCUMENT_TITLE}
        currentPage={currentPage}
        totalPages={totalPages || 1}
        scale={scale}
        isFitWidth={isFitWidth}
        onPrevPage={() => scrollToPage(currentPage - 1)}
        onNextPage={() => scrollToPage(currentPage + 1)}
        onSelectPage={scrollToPage}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onFitWidth={handleFitWidth}
      />

      <main
        ref={containerRef}
        className="flex-1 w-full overflow-x-auto px-3 sm:px-6 py-5 sm:py-8"
      >
        {status === 'loading' && (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto max-w-[794px] flex flex-col items-center justify-center py-24 gap-4"
          >
            <div className="w-8 h-8 rounded-full border-2 border-[#C89B7B] border-t-transparent animate-spin" />
            <p className="text-sm text-[#4B585A]">بارکردنی فایل...</p>
          </div>
        )}

        {status === 'error' && (
          <div
            role="alert"
            className="mx-auto max-w-md my-16 p-6 bg-white border border-[#DDD6CC] text-center space-y-4"
          >
            <p className="text-base font-medium text-[#1F2A2C]">
              نەتوانرا فایلەکە باربکرێت
            </p>
            <button
              type="button"
              onClick={() => setRetryToken((t) => t + 1)}
              className="px-4 py-2 text-sm font-medium bg-[#2E3E40] text-white rounded-md hover:bg-[#233032] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2E3E40]"
            >
              هەوڵدانەوە
            </button>
          </div>
        )}

        {status === 'ready' && pdfDoc && (
          <div
            data-testid="pdf-pages-list"
            className="flex flex-col items-center gap-6 sm:gap-8 min-w-fit mx-auto"
          >
            {Array.from({ length: totalPages }, (_, index) => {
              const pageNumber = index + 1;
              return (
                <PdfPageCanvas
                  key={pageNumber}
                  pdfDoc={pdfDoc}
                  pageNumber={pageNumber}
                  scale={scale}
                  registerPageRef={registerPageRef}
                />
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
