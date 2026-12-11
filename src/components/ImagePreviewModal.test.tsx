import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ImagePreviewModal } from "./ImagePreviewModal";
import { LIBRARIES } from "@/api/config";
import type { LibraryFile } from "@/types/library";

function renderWithClient(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

const img = (id: string, name: string): LibraryFile => ({
  id,
  name,
  size: 1000,
  lastModified: "2026-06-24T00:00:00Z",
});
const imageFile = img("1", "intake-front.jpg");
const lib = LIBRARIES[0]!;

describe("ImagePreviewModal (mock mode)", () => {
  it("shows the file name and a demo-mode placeholder when there are no bytes", async () => {
    renderWithClient(
      <ImagePreviewModal library={lib} images={[imageFile]} startIndex={0} onClose={vi.fn()} />,
    );
    expect(screen.getByText("intake-front.jpg")).toBeInTheDocument();
    // fetchFileBlob returns null in mock → placeholder appears once the query settles.
    expect(await screen.findByText(/preview isn’t available in demo mode/i)).toBeInTheDocument();
    // A single image has no previous/next controls.
    expect(screen.queryByRole("button", { name: /next photo/i })).not.toBeInTheDocument();
  });

  it("never offers a link out to SharePoint, even when the file has a webUrl", () => {
    renderWithClient(
      <ImagePreviewModal
        library={lib}
        images={[{ ...imageFile, webUrl: "https://example.sharepoint.com/x.jpg" }]}
        startIndex={0}
        onClose={vi.fn()}
      />,
    );
    // The kiosk stays self-contained — viewing happens in-app, nothing opens SharePoint.
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("steps through the folder's images with buttons and arrow keys", async () => {
    const images = [img("1", "a.jpg"), img("2", "b.jpg"), img("3", "c.jpg")];
    renderWithClient(
      <ImagePreviewModal library={lib} images={images} startIndex={1} onClose={vi.fn()} />,
    );
    expect(screen.getByText("b.jpg")).toBeInTheDocument();
    expect(screen.getByText("2 / 3")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: /next photo/i }));
    expect(screen.getByText("c.jpg")).toBeInTheDocument();
    // At the last image there's no "next".
    expect(screen.queryByRole("button", { name: /next photo/i })).not.toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByText("a.jpg")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /previous photo/i })).not.toBeInTheDocument();
  });

  it("closes on Escape", () => {
    const onClose = vi.fn();
    renderWithClient(
      <ImagePreviewModal library={lib} images={[imageFile]} startIndex={0} onClose={onClose} />,
    );
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });
});
