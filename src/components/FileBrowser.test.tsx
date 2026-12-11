import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FileBrowser } from "./FileBrowser";
import { LIBRARIES } from "@/api/config";
import { getStoredFileView } from "@/lib/fileView";
import type { LibraryFile } from "@/types/library";

const file = (id: string, name: string): LibraryFile => ({
  id,
  name,
  size: 1,
  lastModified: "",
});
const files = [file("1", "front.jpg"), file("2", "report.pdf")];

function renderBrowser(onPreview = vi.fn()) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <FileBrowser library={LIBRARIES[0]!} files={files} onPreview={onPreview} />
    </QueryClientProvider>,
  );
  return onPreview;
}

describe("FileBrowser", () => {
  beforeEach(() => localStorage.clear());

  it("shows a grid by default, and only images open the viewer", async () => {
    const onPreview = renderBrowser();
    expect(screen.getByRole("button", { name: "Grid view" })).toHaveAttribute("aria-pressed", "true");
    // The image is a button; the PDF is shown but not clickable.
    expect(screen.queryByRole("button", { name: /report\.pdf/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /front\.jpg/ }));
    expect(onPreview).toHaveBeenCalledWith(files[0]);
  });

  it("switches to list view and remembers it", async () => {
    const onPreview = renderBrowser();
    await userEvent.click(screen.getByRole("button", { name: "List view" }));
    expect(screen.getByRole("button", { name: "List view" })).toHaveAttribute("aria-pressed", "true");
    expect(getStoredFileView()).toBe("list");
    await userEvent.click(screen.getByRole("button", { name: /front\.jpg/ }));
    expect(onPreview).toHaveBeenCalledWith(files[0]);
  });

  it("says when the folder is empty", () => {
    const qc = new QueryClient();
    render(
      <QueryClientProvider client={qc}>
        <FileBrowser library={LIBRARIES[0]!} files={[]} onPreview={vi.fn()} />
      </QueryClientProvider>,
    );
    expect(screen.getByText("No files yet.")).toBeInTheDocument();
  });
});
