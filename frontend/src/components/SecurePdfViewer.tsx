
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

export default function SecurePdfViewer({ src, watermark }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<pdfjs.RenderTask | null>(null);

  const [pdfDocument, setPdfDocument] =
    useState<pdfjs.PDFDocumentProxy | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [concealed, setConcealed] = useState(false);

  // Screenshot deterrents. A web page cannot truly block screen capture.
  useEffect(() => {
    const conceal = () => setConcealed(true);

    const onVisibility = () => {
      if (document.hidden) conceal();
    };

    const onKey = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const shortcut =
        (event.ctrlKey || event.metaKey) && (key === "p" || key === "s");
      // Windows and macOS capture shortcuts start with Meta + Shift.
      const capture =
        key === "printscreen" || (event.metaKey && event.shiftKey);

      if (shortcut) event.preventDefault();

      if (shortcut || capture) {
        conceal();
        if (key === "printscreen") {
          void navigator.clipboard?.writeText("").catch(() => {});
        }
      }
    };

    window.addEventListener("blur", conceal);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKey);

    return () => {
      window.removeEventListener("blur", conceal);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
    };
  }, []);

  // Load the PDF.
  useEffect(() => {
    let active = true;
    let loadingTask: ReturnType<typeof pdfjs.getDocument> | null = null;

    setLoading(true);
    setError("");
    setPage(1);
    setPdfDocument(null);

    const load = async () => {
      try {
        const response = await fetch(src);

        if (!response.ok) {
          throw new Error(`Document fetch failed (${response.status}).`);
        }

        const buffer = await response.arrayBuffer();
        const bytes = new Uint8Array(buffer);

        if (
          bytes.length < 5 ||
          bytes[0] !== 0x25 ||
          bytes[1] !== 0x50 ||
          bytes[2] !== 0x44 ||
          bytes[3] !== 0x46 ||
          bytes[4] !== 0x2d
        ) {
          throw new Error("The server did not return a valid PDF.");
        }

        if (!active) return;

        loadingTask = pdfjs.getDocument({
          data: bytes,
        });

        const loadedDocument = await loadingTask.promise;

        if (!active) return;

        setPdfDocument(loadedDocument);
      } catch (cause) {
        if (active) {
          console.error("PDF loading failed:", cause);
          setError(
            cause instanceof Error
              ? cause.message
              : "Unable to load this PDF."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;

      renderTaskRef.current?.cancel();
      renderTaskRef.current = null;

      // Destroying the loading task also frees the loaded document.
      void loadingTask?.destroy();
    };
  }, [src]);

  // Render the selected page.
  useEffect(() => {
    if (!pdfDocument || !canvasRef.current) return;

    let active = true;
    let renderTask: pdfjs.RenderTask | null = null;

    setLoading(true);
    setError("");

    const render = async () => {
      try {
        const pdfPage = await pdfDocument.getPage(page);

        if (!active || !canvasRef.current) return;

        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pdfPage.getViewport({ scale: 1.35 });

        const canvas = canvasRef.current;
        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);

        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;

        renderTask = pdfPage.render({
          canvas,
          viewport,
          transform: pixelRatio === 1
            ? undefined
            : [pixelRatio, 0, 0, pixelRatio, 0, 0],
        });

        renderTaskRef.current = renderTask;

        await renderTask.promise;

        if (active) setLoading(false);
      } catch (cause) {
        if (
          active &&
          !(cause instanceof Error &&
            cause.name === "RenderingCancelledException")
        ) {
          console.error("PDF rendering failed:", cause);
          setError(
            cause instanceof Error
              ? cause.message
              : "Could not render this page."
          );
          setLoading(false);
        }
      } finally {
        if (renderTaskRef.current === renderTask) {
          renderTaskRef.current = null;
        }
      }
    };

    void render();

    return () => {
      active = false;
      renderTask?.cancel();
    };
  }, [pdfDocument, page]);

  return (
    <div
      className="relative overflow-hidden print:hidden rounded-2xl border border-cyan-300/20 bg-[#080e18]"
      onContextMenu={(event) => event.preventDefault()}
      onDragStart={(event) => event.preventDefault()}
      style={{
        WebkitTouchCallout: "none",
        userSelect: "none",
      }}
    >
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2 text-cyan-200">
          <ShieldCheck size={18} />
          <span className="text-xs font-semibold tracking-wider">
            SECURE DOCUMENT VIEW
          </span>
        </div>

        {pdfDocument && (
          <span className="text-xs text-slate-400">
            Page {page} / {pdfDocument.numPages}
          </span>
        )}
      </div>

      <div className="relative flex min-h-[400px] justify-center overflow-auto bg-[#111827] p-4">
        {loading && (
          <div className="absolute inset-0 z-20 flex items-center justify-center gap-2 bg-[#111827]/90 text-cyan-200">
            <LoaderCircle className="animate-spin" />
            Loading document...
          </div>
        )}

        {error && (
          <div className="max-w-2xl self-center rounded-xl border border-red-400/20 bg-red-400/5 p-4 text-sm text-red-300">
            {error}
          </div>
        )}

        {concealed && (
          <button
            type="button"
            onClick={() => setConcealed(false)}
            className="absolute inset-0 z-30 bg-[#111827] text-sm text-cyan-200"
          >
            Document hidden. Click to resume viewing.
          </button>
        )}

        <div className={`relative h-fit ${concealed ? "invisible" : ""}`}>
          <canvas
            ref={canvasRef}
            className={`block h-auto max-w-full ${
              error ? "hidden" : ""
            }`}
            style={{ userSelect: "none" }}
          />

          {pdfDocument && !error && (
            <div
              className="pointer-events-none absolute inset-0 grid select-none grid-cols-2 gap-12 overflow-hidden opacity-[0.16]"
              aria-hidden="true"
            >
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center justify-center -rotate-[35deg] whitespace-nowrap text-xs font-bold text-cyan-900"
                >
                  {watermark}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-center gap-5 border-t border-white/10 px-4 py-3">
        <button
          type="button"
          disabled={page <= 1 || loading || !pdfDocument}
          onClick={() => setPage((current) => Math.max(1, current - 1))}
          className="rounded-lg p-2 text-white hover:bg-white/10 disabled:opacity-30"
          aria-label="Previous page"
        >
          <ChevronLeft />
        </button>

        <span className="text-sm text-slate-300">
          {page}
        </span>

        <button
          type="button"
          disabled={
            !pdfDocument ||
            page >= pdfDocument.numPages ||
            loading
          }
          onClick={() =>
            setPage((current) =>
              Math.min(pdfDocument!.numPages, current + 1)
            )
          }
          className="rounded-lg p-2 text-white hover:bg-white/10 disabled:opacity-30"
          aria-label="Next page"
        >
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
