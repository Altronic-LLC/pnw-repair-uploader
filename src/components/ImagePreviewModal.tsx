import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X, Loader2, ImageOff } from "lucide-react";
import { useFileBlob } from "@/hooks/useLibrary";
import type { LibraryDef } from "@/api/config";
import { Portal } from "./Portal";
import type { LibraryFile } from "@/types/library";

// Horizontal swipe distance (px) that counts as "next/previous photo".
const SWIPE_MIN = 50;

/**
 * Full-screen in-app image viewer (lightbox). Stays inside the locked kiosk —
 * the image is fetched via Graph and shown as a blob, never navigating away to
 * SharePoint. In mock mode there are no real bytes, so a placeholder is shown.
 *
 * Steps through every image in the folder: arrow buttons, swipe, or the
 * keyboard ← / → keys. Escape closes.
 */
export function ImagePreviewModal({
  library,
  images,
  startIndex,
  onClose,
}: {
  library: LibraryDef;
  /** The folder's images, in display order. */
  images: LibraryFile[];
  /** Which image to open on. */
  startIndex: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(() =>
    Math.min(Math.max(startIndex, 0), Math.max(images.length - 1, 0)),
  );
  const file = images[index];
  const count = images.length;
  const hasPrev = index > 0;
  const hasNext = index < count - 1;

  const { data: blob, isLoading, isError, error } = useFileBlob(library, file ?? null);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!blob) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(blob);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [blob]);

  const prev = () => setIndex((i) => Math.max(i - 1, 0));
  const next = () => setIndex((i) => Math.min(i + 1, count - 1));

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(i - 1, 0));
      else if (e.key === "ArrowRight") setIndex((i) => Math.min(i + 1, count - 1));
      else if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [count, onClose]);

  const touchStartX = useRef<number | null>(null);
  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }
  function onTouchEnd(e: React.TouchEvent) {
    const start = touchStartX.current;
    const end = e.changedTouches[0]?.clientX;
    touchStartX.current = null;
    if (start == null || end == null) return;
    const dx = end - start;
    if (dx <= -SWIPE_MIN) next();
    else if (dx >= SWIPE_MIN) prev();
  }

  if (!file) return null;

  return (
    <Portal>
    <div className="fixed inset-0 z-[100] flex flex-col bg-black" onClick={onClose}>
      <div className="flex items-center justify-between gap-3 p-3">
        <span className="min-w-0 truncate text-sm font-medium text-white/80">{file.name}</span>
        <div className="flex shrink-0 items-center gap-2">
          {count > 1 && (
            <span className="text-xs tabular-nums text-white/50">
              {index + 1} / {count}
            </span>
          )}
          <button onClick={onClose} aria-label="Close" className="rounded-full p-2 text-white/80">
            <X className="h-6 w-6" />
          </button>
        </div>
      </div>

      <div
        className="relative flex flex-1 items-center justify-center overflow-hidden p-4"
        onClick={(e) => e.stopPropagation()}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        {isLoading ? (
          <Loader2 className="h-10 w-10 animate-spin text-white/60" />
        ) : isError ? (
          <div className="text-center text-sm text-red-300">
            <ImageOff className="mx-auto mb-2 h-10 w-10" />
            Couldn’t load this image.
            <div className="mt-1 text-xs text-white/40">{(error as Error)?.message}</div>
          </div>
        ) : url ? (
          <img src={url} alt={file.name} className="max-h-full max-w-full object-contain" />
        ) : (
          // Mock mode — no bytes behind the metadata.
          <div className="max-w-sm text-center text-sm text-white/50">
            <ImageOff className="mx-auto mb-2 h-10 w-10" />
            Preview isn’t available in demo mode. In the live app this opens the
            full photo here, inside the kiosk.
          </div>
        )}

        {hasPrev && (
          <NavButton side="left" label="Previous photo" onClick={prev}>
            <ChevronLeft className="h-7 w-7" />
          </NavButton>
        )}
        {hasNext && (
          <NavButton side="right" label="Next photo" onClick={next}>
            <ChevronRight className="h-7 w-7" />
          </NavButton>
        )}
      </div>
    </div>
    </Portal>
  );
}

function NavButton({
  side,
  label,
  onClick,
  children,
}: {
  side: "left" | "right";
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={`absolute top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white/90 active:bg-black/70 ${
        side === "left" ? "left-2" : "right-2"
      }`}
    >
      {children}
    </button>
  );
}
