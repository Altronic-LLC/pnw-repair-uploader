import { beforeEach, describe, expect, it } from "vitest";
import { getStoredLibrary, LIBRARY_STORAGE_KEY, storeLibrary } from "./librarySelection";

describe("library selection", () => {
  beforeEach(() => localStorage.clear());

  it("has no library chosen by default", () => {
    expect(getStoredLibrary()).toBeUndefined();
  });

  it("remembers the chosen library", () => {
    storeLibrary("shop-info");
    expect(getStoredLibrary()?.name).toBe("PNW Repair shop info");
    storeLibrary("cooper-downstream");
    expect(getStoredLibrary()?.name).toBe("Cooper Downstream");
  });

  it("ignores an unknown stored value", () => {
    localStorage.setItem(LIBRARY_STORAGE_KEY, "nope");
    expect(getStoredLibrary()).toBeUndefined();
  });
});
