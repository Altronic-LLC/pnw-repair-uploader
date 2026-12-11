/**
 * Which document library this device works in. Remembered in localStorage so
 * the kiosk (or a phone) reopens in the same library. Nothing is stored by
 * default — the app asks the user to choose before showing any folders.
 */
import { findLibrary, type LibraryDef, type LibraryId } from "@/api/config";

export const LIBRARY_STORAGE_KEY = "pnw-uploader-library";

/** The saved library, or undefined if none chosen (or the saved ID is unknown). */
export function getStoredLibrary(): LibraryDef | undefined {
  if (typeof localStorage === "undefined") return undefined;
  return findLibrary(localStorage.getItem(LIBRARY_STORAGE_KEY));
}

export function storeLibrary(id: LibraryId): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(LIBRARY_STORAGE_KEY, id);
}
