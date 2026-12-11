// =============================================================================
// API configuration — single source of truth for "where does the data come
// from" decisions. Read from Vite env vars at build time.
//
// The USE_MOCK boundary: every Graph call branches on USE_MOCK so the UI can be
// built and demoed against mock data before the real SharePoint library / Entra
// app registration exists.
// =============================================================================

export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

export const GRAPH_BASE = "https://graph.microsoft.com/v1.0";

/** Composite SharePoint site ID: {hostname},{site-guid},{web-guid}. */
export const SP_SITE_ID = import.meta.env.VITE_SP_SITE_ID;

/**
 * Optional explicit drive (document library) ID. If unset, the app targets the
 * site's default drive via `/sites/{id}/drive`.
 */
export const SP_DRIVE_ID = import.meta.env.VITE_SP_DRIVE_ID;

/**
 * Optional folder path (relative to the drive root) the kiosk is scoped to —
 * e.g. "Repairs/Intake". The app opens here instead of the drive root. This is
 * a UX convenience ONLY; real folder access is enforced by SharePoint
 * item-level permissions on the service account, never by this string.
 */
export const SP_ROOT_FOLDER = (import.meta.env.VITE_SP_ROOT_FOLDER ?? "").replace(
  /^\/+|\/+$/g,
  "",
);

// -----------------------------------------------------------------------------
// Document libraries the kiosk can target. Both live on the same SharePoint
// site (SP_SITE_ID) and share the same open-jobs → job → "Job" layout and
// navigation rules (lib/folderRules.ts); only the jobs folder's name differs. The user picks one from the header dropdown; the choice is
// remembered per device (see lib/librarySelection.ts).
// -----------------------------------------------------------------------------

export type LibraryId = "cooper-downstream" | "shop-info";

export interface LibraryDef {
  id: LibraryId;
  /** Display name — also the SharePoint library name used to find its drive. */
  name: string;
  /** Explicit drive ID; if unset the drive is looked up by `name` on the site. */
  driveId?: string;
  /** Drive-root-relative folder the app opens at ("" = library root). */
  rootFolder: string;
  /** Top-level folder holding the job folders — the only one unlocked at the root. */
  openJobsFolder: string;
}

export const LIBRARIES: LibraryDef[] = [
  {
    id: "cooper-downstream",
    name: "Cooper Downstream",
    driveId: SP_DRIVE_ID || undefined,
    rootFolder: SP_ROOT_FOLDER,
    openJobsFolder: "_OPEN JOBS",
  },
  {
    id: "shop-info",
    name: "PNW Repair shop info",
    driveId: import.meta.env.VITE_SP_SHOP_INFO_DRIVE_ID || undefined,
    rootFolder: "",
    openJobsFolder: "Open Jobs",
  },
];

export function findLibrary(id: string | null | undefined): LibraryDef | undefined {
  return LIBRARIES.find((l) => l.id === id);
}

/** Fail loud if real mode is on but the Graph/Entra config is incomplete. */
export function assertGraphConfigured(): void {
  if (USE_MOCK) return;
  const missing: string[] = [];
  if (!import.meta.env.VITE_AZURE_CLIENT_ID) missing.push("VITE_AZURE_CLIENT_ID");
  if (!import.meta.env.VITE_AZURE_TENANT_ID) missing.push("VITE_AZURE_TENANT_ID");
  if (!SP_SITE_ID) missing.push("VITE_SP_SITE_ID");
  if (missing.length) {
    throw new Error(
      `Real mode is on (VITE_USE_MOCK=false) but these env vars are missing: ${missing.join(", ")}`,
    );
  }
}
