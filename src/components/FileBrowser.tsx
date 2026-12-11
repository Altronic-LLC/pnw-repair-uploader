import { FileText, Image as ImageIcon, LayoutGrid, List } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { LibraryDef } from "@/api/config";
import { useThumbnail } from "@/hooks/useLibrary";
import { cn } from "@/lib/cn";
import { getStoredFileView, storeFileView, type FileViewMode } from "@/lib/fileView";
import { isImageFile } from "@/lib/fileTypes";
import type { LibraryFile } from "@/types/library";

interface FileBrowserProps {
  library: LibraryDef;
  files: LibraryFile[] | undefined;
  /** Open the in-app viewer on an image. */
  onPreview: (file: LibraryFile) => void;
}

/**
 * "In this folder": the folder's files as a thumbnail grid or a plain list
 * (toggle remembered per device). Only images are openable (in-app viewer) —
 * this is an upload kiosk, so other files (PDFs, reports) are listed for
 * context but are deliberately non-interactive and never navigate away.
 */
export function FileBrowser({ library, files, onPreview }: FileBrowserProps) {
  const [mode, setMode] = useState<FileViewMode>(getStoredFileView);

  function choose(next: FileViewMode) {
    storeFileView(next);
    setMode(next);
  }

  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-fg-subtle">
          In this folder
        </h2>
        {!!files?.length && (
          <div role="group" aria-label="File view" className="flex rounded-lg border border-border p-0.5">
            <ViewButton active={mode === "grid"} onClick={() => choose("grid")} label="Grid view">
              <LayoutGrid className="h-4 w-4" />
            </ViewButton>
            <ViewButton active={mode === "list"} onClick={() => choose("list")} label="List view">
              <List className="h-4 w-4" />
            </ViewButton>
          </div>
        )}
      </div>

      {!files?.length ? (
        <p className="text-sm text-fg-subtle">No files yet.</p>
      ) : mode === "grid" ? (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
          {files.map((f) => (
            <GridItem key={f.id} library={library} file={f} onPreview={onPreview} />
          ))}
        </ul>
      ) : (
        <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
          {files.map((f) => (
            <ListItem key={f.id} file={f} onPreview={onPreview} />
          ))}
        </ul>
      )}
    </section>
  );
}

function ViewButton({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        "rounded-md p-1.5 transition-colors",
        active ? "bg-surface-3 text-fg" : "text-fg-subtle hover:text-fg",
      )}
    >
      {children}
    </button>
  );
}

function ListItem({ file, onPreview }: { file: LibraryFile; onPreview: (f: LibraryFile) => void }) {
  if (isImageFile(file.name)) {
    return (
      <li>
        <button
          onClick={() => onPreview(file)}
          className="flex w-full items-center gap-2 rounded-md px-1 py-1 text-left text-sm text-fg-muted hover:bg-surface-3"
        >
          <ImageIcon className="h-4 w-4 shrink-0 text-accent" />
          <span className="truncate">{file.name}</span>
        </button>
      </li>
    );
  }
  return (
    <li className="flex items-center gap-2 px-1 py-1 text-sm text-fg-muted">
      <FileText className="h-4 w-4 shrink-0 text-fg-subtle" />
      <span className="truncate">{file.name}</span>
    </li>
  );
}

function GridItem({
  library,
  file,
  onPreview,
}: {
  library: LibraryDef;
  file: LibraryFile;
  onPreview: (f: LibraryFile) => void;
}) {
  const caption = (
    <span className="block truncate px-0.5 pt-1 text-xs text-fg-muted" title={file.name}>
      {file.name}
    </span>
  );

  if (!isImageFile(file.name)) {
    return (
      <li className="min-w-0">
        <div className="flex aspect-square items-center justify-center rounded-lg border border-border bg-surface-2">
          <FileText className="h-8 w-8 text-fg-subtle" />
        </div>
        {caption}
      </li>
    );
  }
  return (
    <li className="min-w-0">
      <button onClick={() => onPreview(file)} className="block w-full text-left active:opacity-80">
        <Thumbnail library={library} file={file} />
        {caption}
      </button>
    </li>
  );
}

/** Square image tile. Loads its thumbnail only once scrolled into view. */
function Thumbnail({ library, file }: { library: LibraryDef; file: LibraryFile }) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref);
  const { data: url } = useThumbnail(library, file, inView);
  const [failed, setFailed] = useState(false);

  return (
    <div
      ref={ref}
      className="flex aspect-square items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-2"
    >
      {url && !failed ? (
        <img
          src={url}
          alt={file.name}
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <ImageIcon className="h-8 w-8 text-accent/70" />
      )}
    </div>
  );
}

/** True once the element has come near the viewport (then stays true). */
function useInView(ref: React.RefObject<Element | null>): boolean {
  const [inView, setInView] = useState(
    () => typeof IntersectionObserver === "undefined",
  );
  useEffect(() => {
    if (inView || !ref.current) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) setInView(true);
      },
      { rootMargin: "200px" },
    );
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, [inView, ref]);
  return inView;
}
