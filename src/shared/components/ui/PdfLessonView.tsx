"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Download, ZoomIn, ZoomOut } from "lucide-react";

type Props = {
  url: string;
  title: string;
};

const MIN_ZOOM = 0.75;
const MAX_ZOOM = 2;

export function PdfLessonView({ url, title }: Props) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasMap = useRef(new Map<number, HTMLCanvasElement>());
  const docRef = useRef<{
    cleanup: (keepLoadedFonts?: boolean) => Promise<unknown>;
    getPage: (n: number) => Promise<PdfPage>;
    numPages: number;
  } | null>(null);
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [frameWidth, setFrameWidth] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    setStatus("loading");
    setPage(1);
    setZoom(1);
    setPageCount(0);
    canvasMap.current.clear();

    let task: {
      destroy: () => Promise<void>;
      promise: Promise<{
        numPages: number;
        cleanup: () => Promise<unknown>;
        getPage: (n: number) => Promise<PdfPage>;
      }>;
    } | null = null;

    void (async () => {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      task = pdfjs.getDocument({
        url,
        disableAutoFetch: true,
        rangeChunkSize: 65536,
      });
      try {
        const doc = await task.promise;
        if (cancelled) {
          await doc.cleanup();
          return;
        }
        docRef.current = doc;
        setPageCount(doc.numPages);
        setStatus("ready");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      void task?.destroy();
      const doc = docRef.current;
      docRef.current = null;
      void doc?.cleanup();
    };
  }, [url]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      setFrameWidth((current) => (Math.abs(current - width) < 2 ? current : Math.round(width)));
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [status]);

  useEffect(() => {
    const doc = docRef.current;
    const stage = stageRef.current;
    if (status !== "ready" || !doc || !stage || pageCount === 0) return;

    let cancelled = false;
    const tasks: { cancel: () => void }[] = [];

    void (async () => {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      for (let number = 1; number <= pageCount; number += 1) {
        if (cancelled) return;
        const canvas = canvasMap.current.get(number);
        if (!canvas) continue;
        const pdfPage = await doc.getPage(number);
        if (cancelled) return;

        const base = pdfPage.getViewport({ scale: 1 });
        const styles = window.getComputedStyle(stage);
        const pad = Number.parseFloat(styles.paddingLeft) + Number.parseFloat(styles.paddingRight);
        const fit = Math.min(1.6, Math.max(0.6, (stage.clientWidth - pad) / base.width));
        const display = pdfPage.getViewport({ scale: fit * zoom });
        canvas.width = Math.floor(display.width * pixelRatio);
        canvas.height = Math.floor(display.height * pixelRatio);
        canvas.style.width = `${Math.floor(display.width)}px`;
        canvas.style.height = `${Math.floor(display.height)}px`;

        const renderTask = pdfPage.render({
          canvas,
          viewport: display,
          transform: pixelRatio === 1 ? undefined : [pixelRatio, 0, 0, pixelRatio, 0, 0],
        });
        tasks.push(renderTask);
        try {
          await renderTask.promise;
        } catch {
          // A zoom or resize cancels the paint that was in progress.
        }
      }
    })();

    return () => {
      cancelled = true;
      tasks.forEach((task) => task.cancel());
    };
  }, [frameWidth, pageCount, status, zoom]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || status !== "ready" || pageCount === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const number = Number((visible?.target as HTMLElement | undefined)?.dataset.page);
        if (number) setPage(number);
      },
      { root: stage, threshold: [0.35, 0.6] },
    );

    canvasMap.current.forEach((canvas) => observer.observe(canvas));
    return () => observer.disconnect();
  }, [pageCount, status, frameWidth, zoom]);

  if (status === "error") {
    return (
      <iframe
        title={title}
        src={`${url}#navpanes=0`}
        className="h-[72vh] w-full rounded-2xl border border-[var(--line)] bg-white"
      />
    );
  }

  return (
    <div className="border-t border-[var(--line)] bg-[#f3f4f6]">
      <div className="flex h-11 items-center justify-between gap-3 border-b border-[var(--line)] bg-white px-4">
        <p className="text-sm tabular-nums text-[var(--muted)]">
          {status === "ready" ? `Page ${page} of ${pageCount}` : "Opening document"}
        </p>
        <div className="flex items-center gap-0.5">
          <ToolbarButton
            label="Zoom out"
            disabled={zoom <= MIN_ZOOM}
            onClick={() => setZoom((current) => Math.max(MIN_ZOOM, roundZoom(current - 0.15)))}
          >
            <ZoomOut className="h-4 w-4" />
          </ToolbarButton>
          <span className="w-12 text-center text-xs tabular-nums text-[var(--muted)]">
            {Math.round(zoom * 100)}%
          </span>
          <ToolbarButton
            label="Zoom in"
            disabled={zoom >= MAX_ZOOM}
            onClick={() => setZoom((current) => Math.min(MAX_ZOOM, roundZoom(current + 0.15)))}
          >
            <ZoomIn className="h-4 w-4" />
          </ToolbarButton>
          <span className="mx-1 h-4 w-px bg-[var(--line)]" aria-hidden />
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            aria-label="Download PDF"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--ink)] hover:bg-[var(--background)]"
          >
            <Download className="h-4 w-4" />
          </a>
        </div>
      </div>

      <div ref={stageRef} className="h-[min(78vh,920px)] overflow-auto px-4 py-6 md:px-8">
        {status === "loading" ? (
          <p className="flex h-full items-center justify-center text-sm text-[var(--muted)]">
            Opening document…
          </p>
        ) : (
          <div className="mx-auto flex w-fit flex-col items-center gap-8">
            {Array.from({ length: pageCount }, (_, index) => {
              const number = index + 1;
              return (
                <canvas
                  key={number}
                  data-page={number}
                  ref={(node) => {
                    if (node) canvasMap.current.set(number, node);
                    else canvasMap.current.delete(number);
                  }}
                  className="block bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06),0_12px_32px_rgba(15,23,42,0.08)] ring-1 ring-black/5"
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function ToolbarButton({
  label,
  disabled,
  onClick,
  children,
}: {
  label: string;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="inline-flex h-8 w-8 items-center justify-center text-[var(--ink)] hover:bg-[var(--background)] disabled:opacity-35"
    >
      {children}
    </button>
  );
}

function roundZoom(value: number) {
  return Math.round(value * 100) / 100;
}

type PdfPage = {
  getViewport: (params: { scale: number }) => { width: number; height: number };
  render: (params: {
    canvas: HTMLCanvasElement;
    viewport: { width: number; height: number };
    transform?: number[];
  }) => { cancel: () => void; promise: Promise<void> };
};
