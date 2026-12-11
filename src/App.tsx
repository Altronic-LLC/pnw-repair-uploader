import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ChooseLibrary } from "@/components/LibrarySelect";
import { useSelectedLibrary } from "@/hooks/useSelectedLibrary";
import { UploadView } from "@/views/UploadView";

/**
 * Single-screen app. No router — the kiosk does exactly one thing: navigate
 * folders and upload photos. The header dropdown picks the document library
 * (remembered per device); until one is chosen, a chooser fills the screen.
 */
export function App() {
  const { library, select } = useSelectedLibrary();
  return (
    <div className="flex h-full flex-col">
      <Header library={library} onSelectLibrary={select} />
      <main className="min-h-0 flex-1">
        {library ? (
          // Keyed by library so switching starts fresh at that library's root.
          <UploadView key={library.id} library={library} />
        ) : (
          <ChooseLibrary onChange={select} />
        )}
      </main>
      <Footer />
    </div>
  );
}
