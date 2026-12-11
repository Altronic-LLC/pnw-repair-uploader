import { beforeEach, describe, expect, it } from "vitest";
import { FILE_VIEW_STORAGE_KEY, getStoredFileView, storeFileView } from "./fileView";

describe("file view mode", () => {
  beforeEach(() => localStorage.clear());

  it("defaults to grid", () => {
    expect(getStoredFileView()).toBe("grid");
  });

  it("remembers the chosen mode", () => {
    storeFileView("list");
    expect(getStoredFileView()).toBe("list");
    storeFileView("grid");
    expect(getStoredFileView()).toBe("grid");
  });

  it("falls back to grid for an unknown stored value", () => {
    localStorage.setItem(FILE_VIEW_STORAGE_KEY, "tiles");
    expect(getStoredFileView()).toBe("grid");
  });
});
