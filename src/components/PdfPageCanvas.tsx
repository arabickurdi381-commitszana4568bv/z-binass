import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';

interface PdfPageCanvasProps {
  pdfDoc: PDFDocumentProxy;
  pageNumber: number;
  scale: number;
  registerPageRef: (pageNumber: number, el: HTMLElement | null) => void;
}

export function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  scale,
  registerPageRef,
}: PdfPageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number } | null>(null);
  const [isRendering, setIsRendering] = useState(true);

  useEffect(() => {
    let isCancelled = false;
    let renderTask: RenderTask | null = null;

    async function renderPage() {
      try {
        setIsRendering(true);
        const page = await pdfDoc.getPage(pageNumber);
        if (isCancelled) return;

        const viewport = page.getViewport({ scale });
        const cssWidth = Math.floor(viewport.width);
        const cssHeight = Math.floor(viewport.height);
        setDimensions({ width: cssWidth, height: cssHeight });

        const canvas = canvasRef.current;
        if (!canvas || isCancelled) return;

        const outputScale = Math.min(window.devicePixelRatio || 1, 2.5);
        canvas.width = Math.floor(viewport.width * outputScale);
        canvas.height = Math.floor(viewport.height * outputScale);
        canvas.style.width = `${cssWidth}px`;
        canvas.style.height = `${cssHeight}px`;

        const context = canvas.getContext('2d');
        if (!context) return;

        const transform =
          outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined;

        renderTask = page.render({
          canvas,
          canvasContext: context,
          transform,
          viewport,
        });

        await renderTask.promise;
        if (!isCancelled) {
          setIsRendering(false);
        }
      } catch (err: unknown) {
        const errorName =
          err && typeof err === 'object' && 'name' in err
            ? (err as { name?: string }).name
            : '';
        if (errorName !== 'RenderingCancelledException' && !isCancelled) {
          setIsRendering(false);
        }
      }
    }

    renderPage();

    return () => {
      isCancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, pageNumber, scale]);

  return (
    <section
      ref={(el) => registerPageRef(pageNumber, el)}
      data-testid={`pdf-page-${pageNumber}`}
      data-page-number={pageNumber}
      aria-label={`لاپەڕە ${pageNumber}`}
      className="flex flex-col items-center scroll-mt-16"
    >
      <div
        className="relative bg-white border border-[#DDD6CC] shadow-[0_2px_14px_rgba(31,42,44,0.06)] overflow-hidden transition-opacity duration-150"
        style={
          dimensions
            ? { width: `${dimensions.width}px`, height: `${dimensions.height}px` }
            : { width: '100%', maxWidth: '794px', aspectRatio: '595 / 842' }
        }
      >
        <canvas
          ref={canvasRef}
          className={`block transition-opacity duration-150 ${
            isRendering ? 'opacity-80' : 'opacity-100'
          }`}
        />
      </div>
      <p className="mt-2 text-xs text-[#6B7274] tabular-nums select-none">
        لاپەڕە {pageNumber}
      </p>
    </section>
  );
}
