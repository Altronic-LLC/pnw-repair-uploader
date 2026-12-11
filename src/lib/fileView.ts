/**
 * How the "In this folder" list is shown: a thumbnail grid or a plain list.
 * Remembered per device in localStorage; grid by default.
 */
export type FileViewMode = "grid" | "list";

export const FILE_VIEW_STORAGE_KEY = "pnw-uploader-file-view";

export function getStoredFileView(): FileViewMode {
  if (typeof localStorage === "undefined") return "grid";
  return localStorage.getItem(FILE_VIEW_STORAGE_KEY) === "list" ? "list" : "grid";
}

export function storeFileView(mode: FileViewMode): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(FILE_VIEW_STORAGE_KEY, mode);
}
