import { ChevronDown, Library } from "lucide-react";
import { LIBRARIES, type LibraryDef, type LibraryId } from "@/api/config";

interface LibrarySelectProps {
  value: LibraryDef | undefined;
  onChange: (id: LibraryId) => void;
}

/** Header dropdown for picking the document library. */
export function LibrarySelect({ value, onChange }: LibrarySelectProps) {
  return (
    <label className="relative flex min-w-0 items-center">
      <span className="sr-only">Document library</span>
      <Library className="pointer-events-none absolute left-2.5 h-4 w-4 text-fg-subtle" />
      <select
        value={value?.id ?? ""}
        onChange={(e) => onChange(e.target.value as LibraryId)}
        className="w-full min-w-0 appearance-none truncate rounded-lg border border-border bg-surface py-1.5 pl-8 pr-8 text-sm font-medium text-fg hover:border-fg-faint focus:outline-none focus:ring-2 focus:ring-accent"
      >
        <option value="" disabled>
          Choose a library…
        </option>
        {LIBRARIES.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 h-4 w-4 text-fg-subtle" />
    </label>
  );
}

/** Full-screen prompt shown until a library has been chosen on this device. */
export function ChooseLibrary({ onChange }: { onChange: (id: LibraryId) => void }) {
  return (
    <div className="mx-auto flex h-full w-full max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <Library className="h-10 w-10 text-accent" />
      <div>
        <h1 className="text-lg font-semibold">Choose a library</h1>
        <p className="mt-1 text-sm text-fg-subtle">
          Pick where photos go. This device will remember your choice — you can switch any time
          from the dropdown at the top.
        </p>
      </div>
      <div className="flex w-full flex-col gap-2">
        {LIBRARIES.map((l) => (
          <button
            key={l.id}
            onClick={() => onChange(l.id)}
            className="rounded-xl border border-border bg-surface px-4 py-4 text-base font-semibold shadow-sm hover:border-fg-faint active:bg-surface-2"
          >
            {l.name}
          </button>
        ))}
      </div>
    </div>
  );
}
