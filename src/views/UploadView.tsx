import { Camera, ChevronLeft, FileText, Images, Image as ImageIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Breadcrumb } from "@/components/Breadcrumb";
import { CameraCapture } from "@/components/CameraCapture";
import { FolderPicker } from "@/components/FolderPicker";
import { ImagePreviewModal } from "@/components/ImagePreviewModal";
import { NameImageModal } from "@/components/NameImageModal";
import { UploadQueue } from "@/components/UploadQueue";
import { useFiles, useUpload } from "@/hooks/useLibrary";
import type { LibraryDef } from "@/api/config";
import { canUploadHere, showFilesHere } from "@/lib/folderRules";
import { isImageFile } from "@/lib/fileTypes";
import { isTouchDevice } from "@/lib/device";
import type { LibraryFile, PendingUpload } from "@/types/library";

interface Captured {
  blob: Blob;
  suggestedName: string;
  previewUrl: string;
}

// How long a finished upload lingers in the "This session" list before it
// auto-clears (the file itself is already shown in the folder by then).
const DONE_DISMISS_MS = 4000;

/**
 * The whole kiosk flow:
 *   1. Navigate folders (FolderPicker) starting at the library's root folder.
 *   2. See what's already in the current folder.
 *   3. Take a photo → name it (NameImageModal, with duplicate-name guard) →
 *      it joins the upload queue and uploads with per-item progress + retry.
 *
 * Layout scales from phone → tablet (portrait & landscape) → desktop: a single
 * centered column that widens to max-w-3xl, with folders/files in responsive
 * grids. The camera and naming modal are overlays that fill any viewport.
 */
export function UploadView({ library }: { library: LibraryDef }) {
  const root = library.rootFolder;
  const [path, setPath] = useState<string>(root);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [captured, setCaptured] = useState<Captured | null>(null);
  const [previewFile, setPreviewFile] = useState<LibraryFile | null>(null);
  const [uploads, setUploads] = useState<PendingUpload[]>([]);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const idRef = useRef(0);
  // Phones and tablets have a real photo library, so offer it as a direct
  // second route into the same naming/upload flow. Fixed for the session.
  const [onTouchDevice] = useState(isTouchDevice);
  // Pending auto-dismiss timers for finished uploads, cleared on unmount.
  const dismissTimers = useRef<number[]>([]);
  useEffect(() => () => dismissTimers.current.forEach((t) => clearTimeout(t)), []);

  // Files only show (and are only fetched) inside a "Job" folder or deeper.
  const filesVisible = showFilesHere(path, library.openJobsFolder);
  const { data: files } = useFiles(library, filesVisible ? path : null);
  const upload = useUpload(library);

  // Names that would collide in the CURRENT folder: existing files + anything
  // already queued/uploaded to this folder this session.
  const existingNames = useMemo(() => {
    const fromFolder = files?.map((f) => f.name) ?? [];
    const fromSession = uploads
      .filter((u) => u.folderPath === path && u.status !== "error")
      .map((u) => u.fileName);
    return [...fromFolder, ...fromSession];
  }, [files, uploads, path]);

  function patch(localId: string, p: Partial<PendingUpload>) {
    setUploads((prev) => prev.map((u) => (u.localId === localId ? { ...u, ...p } : u)));
  }

  function runUpload(item: PendingUpload) {
    patch(item.localId, { status: "uploading", progress: 0, error: undefined });
    upload.mutate(
      {
        folderPath: item.folderPath,
        fileName: item.fileName,
        blob: item.blob,
        onProgress: (pct) => patch(item.localId, { progress: pct }),
      },
      {
        onSuccess: () => {
          // The file is now shown in the folder (optimistic insert in useUpload),
          // so let the "This session" row briefly confirm, then auto-clear it.
          patch(item.localId, { status: "done", progress: 100 });
          const t = window.setTimeout(() => removeUpload(item.localId), DONE_DISMISS_MS);
          dismissTimers.current.push(t);
        },
        onError: (err) =>
          patch(item.localId, { status: "error", error: friendlyError(err) }),
      },
    );
  }

  // Step 1: camera/file produced an image — open the naming modal.
  function handleCapture(blob: Blob, suggestedName: string) {
    setCameraOpen(false);
    setCaptured({ blob, suggestedName, previewUrl: URL.createObjectURL(blob) });
  }

  // Same step 1, entered straight from the device gallery (no camera overlay).
  function handleGalleryPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleCapture(file, file.name);
    e.target.value = "";
  }

  // Step 2: user confirmed a (validated, unique) name — start the upload. The
  // queue item takes ownership of the preview URL, so we don't revoke it here.
  function confirmName(fileName: string) {
    if (!captured) return;
    const item: PendingUpload = {
      localId: `u${idRef.current++}`,
      fileName,
      folderPath: path,
      blob: captured.blob,
      previewUrl: captured.previewUrl,
      status: "queued",
      progress: 0,
    };
    setUploads((prev) => [item, ...prev]);
    setCaptured(null);
    runUpload(item);
  }

  function cancelName() {
    if (captured) URL.revokeObjectURL(captured.previewUrl);
    setCaptured(null);
  }

  function retryUpload(localId: string) {
    const item = uploads.find((u) => u.localId === localId);
    if (item) runUpload(item);
  }

  function removeUpload(localId: string) {
    setUploads((prev) => {
      const target = prev.find((u) => u.localId === localId);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((u) => u.localId !== localId);
    });
  }

  const atRoot = path === root;
  const folderName = path.split("/").filter(Boolean).pop() ?? library.name;

  return (
    <div className="mx-auto flex h-full w-full max-w-3xl flex-col">
      {/* Back + full folder path */}
      <div className="flex items-start gap-3 border-b border-border px-4 py-3">
        {!atRoot && (
          <button
            onClick={() => setPath(parentOf(path, root))}
            className="mt-0.5 flex shrink-0 items-center gap-1 text-sm text-fg-muted active:opacity-70"
          >
            <ChevronLeft className="h-5 w-5" /> Back
          </button>
        )}
        <Breadcrumb path={path} rootLabel={library.name} onNavigate={setPath} />
      </div>

      <div className="flex-1 overflow-y-auto pb-2">
        {/* Always allow drilling into subfolders. */}
        <FolderPicker library={library} parentPath={path} onOpen={setPath} />

        <div className="space-y-5 p-4">
          {filesVisible && (
            <section>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-subtle">
                In this folder
              </h2>
              {files?.length ? (
                <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                  {files.map((f) => (
                    <FileItem key={f.id} file={f} onPreview={setPreviewFile} />
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-fg-subtle">No files yet.</p>
              )}
            </section>
          )}

          {uploads.length > 0 && (
            <section>
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-subtle">
                This session
              </h2>
              <UploadQueue uploads={uploads} onRemove={removeUpload} onRetry={retryUpload} />
            </section>
          )}
        </div>
      </div>

      {/* Capture button — only inside a job's "Job" folder or deeper. Uploads
          go into whatever folder is currently open. */}
      {canUploadHere(path, library.openJobsFolder) && (
        <div className="border-t border-border p-4">
          <p className="mb-2 text-center text-xs text-fg-subtle">
            Photo will be saved to{" "}
            <span className="font-medium text-fg">{folderName}</span>
          </p>
          <div className="mx-auto flex w-full max-w-md gap-3">
            <button
              onClick={() => setCameraOpen(true)}
              className="flex flex-1 items-center justify-center gap-3 rounded-xl bg-accent py-4 text-lg font-semibold text-white active:scale-[0.98]"
            >
              <Camera className="h-6 w-6" /> Take photo
            </button>
            {onTouchDevice && (
              <button
                onClick={() => galleryInputRef.current?.click()}
                className="flex flex-1 items-center justify-center gap-3 rounded-xl border border-border bg-surface-2 py-4 text-lg font-semibold text-fg active:scale-[0.98]"
              >
                <Images className="h-6 w-6" /> Gallery
              </button>
            )}
          </div>
          {/* No `capture` attribute — that is what makes the OS open the photo
              gallery rather than the camera. */}
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            onChange={handleGalleryPick}
            className="hidden"
          />
        </div>
      )}

      {cameraOpen && (
        <CameraCapture onCapture={handleCapture} onClose={() => setCameraOpen(false)} />
      )}

      {captured && (
        <NameImageModal
          suggestedName={captured.suggestedName}
          previewUrl={captured.previewUrl}
          destination={folderName}
          existingNames={existingNames}
          onConfirm={confirmName}
          onCancel={cancelName}
        />
      )}

      {previewFile && (
        <ImagePreviewModal library={library} file={previewFile} onClose={() => setPreviewFile(null)} />
      )}
    </div>
  );
}

/**
 * One file row. Only images are openable (in-app lightbox) — this is an
 * upload kiosk, so other files (PDFs, reports) are listed for context but are
 * deliberately non-interactive and never navigate the device away.
 */
function FileItem({
  file,
  onPreview,
}: {
  file: LibraryFile;
  onPreview: (file: LibraryFile) => void;
}) {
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

/** Parent folder path, not going above the configured root. */
function parentOf(path: string, root: string): string {
  const parts = path.split("/").filter(Boolean);
  parts.pop();
  const parent = parts.join("/");
  return parent.length >= root.length ? parent : root;
}

/** Turn a raw upload error into something a shop-floor user can act on. */
function friendlyError(err: Error): string {
  const msg = err.message ?? "Upload failed";
  if (/Not signed in|session|401/i.test(msg)) return "Sign-in expired — sign in again.";
  if (/403|denied|permission/i.test(msg)) return "You don’t have permission to upload here.";
  if (/network|fetch|Failed to fetch/i.test(msg)) return "Network problem — check the connection and retry.";
  if (msg.length <= 120) return msg;
  // Long Graph error body — surface the useful bits (HTTP status + error code)
  // instead of a bare "tap retry" so failures are diagnosable.
  const status = msg.match(/\((\d{3})\)/)?.[1];
  const code = msg.match(/"code"\s*:\s*"([^"]+)"/)?.[1];
  if (status || code) {
    return `Upload failed${status ? ` (${status})` : ""}${code ? `: ${code}` : ""} — tap retry.`;
  }
  return "Upload failed — tap retry.";
}
