import { useCallback, useState } from "react";
import type { LibraryDef, LibraryId } from "@/api/config";
import { findLibrary } from "@/api/config";
import { getStoredLibrary, storeLibrary } from "@/lib/librarySelection";

/** The library chosen on this device (undefined until the user picks one). */
export function useSelectedLibrary() {
  const [library, setLibrary] = useState<LibraryDef | undefined>(getStoredLibrary);
  const select = useCallback((id: LibraryId) => {
    const lib = findLibrary(id);
    if (!lib) return;
    storeLibrary(id);
    setLibrary(lib);
  }, []);
  return { library, select };
}
