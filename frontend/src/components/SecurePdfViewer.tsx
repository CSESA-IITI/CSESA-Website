
import { useEffect, useRef, useState } from "react";
import * as pdfjs from "pdfjs-dist";
import pdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import {
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  ShieldCheck,
} from "lucide-react";

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker;

interface Props {
  src: string;
  watermark: string;
}

export default function SecurePdfViewer({
  src,
  watermark,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [document, setDocument] =
    useState<pdfjs.PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setPage(1);
    setDocument(null);

    const task = pdfjs.getDocument(src);

    task.promise
      .then((pdf) => {
        if (active) setDocument(pdf);
      })
      .catch(() => {
        if (active) setError("Unable to render this document.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      void task.destroy();
    };
  }, [src]);

  useEffect(() => {
    if (!document || !canvasRef.current) return;

    let active = true;
    let renderTask: pdfjs.RenderTask | undefined;

    const render = async () => {
      try {
        const pdfPage = await document.getPage(page);
        if (!active || !canvasRef.current) return;

        const viewport = pdfPage.getViewport({ scale: 1.35 });
        const canvas = canvasRef.current;
        const context = canvas.getContext("2d");

        if (!context) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        renderTask = pdfPage.render({
          canvasContext: context,
          viewport,
        });

        await renderTask.promise;
      } catch (err) {
        if (active) {
          console.error("PDF rendering failed", err);
        }
      }
    };

    void render();

    return () => {
      active = false;
      renderTask?.cancel();
    };
  }, [document, page]);

  return (
    <div
      className="relative overflow-hidden rounded-2xl border
        border-cyan-300/20 bg-[#080e18]"
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="flex items-center justify-between border-b
        border-white/10 px-4 py-3">
        <div className="flex items-center gap-2 text-cyan-200">
          <ShieldCheck size={18} />
          <span className="text-xs font-semibold tracking-wider">
            SECURE DOCUMENT VIEW
          </span>
        </div>

        {document && (
          <span className="text-xs text-slate-400">
            Page {page} / {document.numPages}
          </span>
        )}
      </div>

      <div className="relative flex min-h-[400px] justify-center
        overflow-auto bg-[#111827] p-4">

        {loading && (
          <div className="flex items-center gap-2 text-cyan-200">
            <LoaderCircle className="animate-spin" />
            Loading secure document...
          </div>
        )}

        {error && (
          <p className="text-red-400">{error}</p>
        )}

        <div className="relative h-fit">
          <canvas
            ref={canvasRef}
            className={`max-w-full ${
              loading || error ? "hidden" : "block"
            }`}
            style={{
              height: "auto",
              userSelect: "none",
            }}
          />

          {!loading && !error && (
            <div
              className="pointer-events-none absolute inset-0
                grid select-none grid-cols-2 gap-12 overflow-hidden
                opacity-[0.13]"
              aria-hidden="true"
            >
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center justify-center
                    -rotate-35 whitespace-nowrap text-xs
                    font-bold text-cyan-900"
                >
                  {watermark}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-center gap-5
        border-t border-white/10 px-4 py-3">

        <button
          disabled={page <= 1 || loading}
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          className="rounded-lg p-2 text-white hover:bg-white/10
            disabled:opacity-30"
          aria-label="Previous page"
        >
          <ChevronLeft />
        </button>

        <span className="text-sm text-slate-300">
          {page}
        </span>

        <button
          disabled={!document || page >= document.numPages || loading}
          onClick={() =>
            setPage((p) =>
              Math.min(document!.numPages, p + 1)
            )
          }
          className="rounded-lg p-2 text-white hover:bg-white/10
            disabled:opacity-30"
          aria-label="Next page"
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
