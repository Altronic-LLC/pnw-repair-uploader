import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  fetchFileBlob,
  fetchThumbnailUrl,
  listFiles,
  listFolders,
  uploadFile,
} from "@/api/library";
import type { LibraryDef } from "@/api/config";
import type { LibraryFile } from "@/types/library";

// Every query key starts with the library ID so the two libraries never share
// cached folder/file lists (the same path can exist in both).

/** Subfolders under a given path (defaults to the library's root folder). */
export function useFolders(lib: LibraryDef, parentPath?: string) {
  return useQuery({
    queryKey: [lib.id, "folders", parentPath ?? "__root__"],
    queryFn: () => listFolders(lib, parentPath),
  });
}

/** Files already present in a folder. Disabled until a folder is chosen. */
export function useFiles(lib: LibraryDef, folderPath: string | null) {
  return useQuery({
    queryKey: [lib.id, "files", folderPath],
    queryFn: () => listFiles(lib, folderPath as string),
    enabled: folderPath != null,
  });
}

/** Fetch a file's bytes for preview. Returns null in mock mode (no real bytes). */
export function useFileBlob(lib: LibraryDef, file: LibraryFile | null) {
  return useQuery({
    queryKey: [lib.id, "fileBlob", file?.id],
    queryFn: () => fetchFileBlob(lib, file as LibraryFile),
    enabled: file != null,
    staleTime: 5 * 60_000,
  });
}

/**
 * Thumbnail URL for a grid tile. Only fetched once `enabled` (the tile is on
 * screen). Thumbnail URLs expire, so they're refreshed after 30 minutes.
 */
export function useThumbnail(lib: LibraryDef, file: LibraryFile, enabled: boolean) {
  return useQuery({
    queryKey: [lib.id, "thumbnail", file.id],
    queryFn: () => fetchThumbnailUrl(lib, file),
    enabled,
    staleTime: 30 * 60_000,
    retry: false,
  });
}

export interface UploadArgs {
  folderPath: string;
  fileName: string;
  blob: Blob;
  onProgress?: (pct: number) => void;
}

/** Upload a file, then optimistically show it in the folder's file list. */
export function useUpload(lib: LibraryDef) {
  const qc = useQueryClient();
  return useMutation<LibraryFile, Error, UploadArgs>({
    mutationFn: ({ folderPath, fileName, blob, onProgress }) =>
      uploadFile(lib, folderPath, fileName, blob, onProgress),
    onSuccess: (file, { folderPath }) => {
      // Show the uploaded photo in its folder right away, using the real item
      // Graph returned (not a guess). We deliberately DON'T invalidate/refetch
      // here — a race with SharePoint's listing could briefly drop the file the
      // user just saw. It reconciles on the next natural refetch.
      qc.setQueryData<LibraryFile[]>([lib.id, "files", folderPath], (prev) => {
        const list = prev ?? [];
        return list.some((f) => f.id === file.id) ? list : [file, ...list];
      });
    },
  });
}
