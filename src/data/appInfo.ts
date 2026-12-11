// =============================================================================
// Developer "About / Info" content — drives the Info modal in the footer.
//
// This is the in-app README a developer sees when they open the Info button.
// Keep it current: when you change the architecture (add/remove a module,
// route, env var, or change the flow), update the relevant array here in the
// SAME change. See CLAUDE.md "App Info protocol".
// =============================================================================

/** GitHub repo URL — set once the repo exists; null shows "not yet created". */
export const REPO_URL: string | null = "https://github.com/Altronic-LLC/pnw-repair-uploader";

export const MAINTAINER_EMAIL = "ray.white@altronic-llc.com";

export const APP_DESCRIPTION = [
  "PNW Repair Uploader is a single-purpose kiosk web app for a locked-down device at PNW Repair.",
  "A technician signs in once with a Microsoft (Entra) service account, chooses a document library from the header dropdown (“Cooper Downstream” or “PNW Repair shop info”, remembered per device), picks a folder in it, launches the device camera from inside the app, names the photo, and uploads it straight into that folder via Microsoft Graph.",
  "It is a standalone static single-page app (no backend) hosted on GitHub Pages.",
];

export const HOW_IT_WORKS = [
  "Sign in — Entra ID SSO (Authorization Code + PKCE, a public client with no secret). On a kiosk this happens once; the token is cached so the device stays signed in.",
  "Choose a library — the header dropdown switches between “Cooper Downstream” and “PNW Repair shop info”. Nothing is selected on first launch; the choice is saved in this browser's localStorage.",
  "Navigate to a job — both libraries use the same rules (the jobs folder is “_OPEN JOBS” in Cooper Downstream and “Open Jobs” in PNW Repair shop info; below, “_OPEN JOBS” means whichever applies): the kiosk is locked to the photo workflow: at the top level only _OPEN JOBS is open (other folders show greyed/locked); inside _OPEN JOBS all job folders are shown (the “_”-prefixed template folders are hidden); inside a job only its “Job” folder is shown (no files at that level); inside “Job” all files and folders are shown. Files and the Take photo button only appear inside “Job” or below.",
  "Capture — the in-app camera (getUserMedia live preview → JPEG) takes a photo, with a native file-picker fallback. On phones and tablets a Gallery button also opens the device photo library, for uploading a picture taken earlier.",
  "Name & validate — a dialog names the file and blocks duplicate names (case-insensitive) and illegal characters before upload.",
  "Upload — small files use a single PUT; large photos use a resumable chunked upload session with a progress bar. Failures show a clear error + Retry.",
  "View — a folder's files show as a thumbnail grid (SharePoint-generated thumbnails, loaded as tiles scroll into view) or a plain list; the choice is remembered per device. Tap a photo to view it full-screen inside the app (fetched via Graph) and step through the folder's photos with arrows, swipe, or ← / →. Other file types (PDFs, reports) are listed for context but aren't openable — the kiosk is for uploading images.",
];

export const SECURITY_MODEL = [
  "The static bundle is public and readable — client-side gating (which folders show, disabled buttons) is UX only, never a security boundary.",
  "Real enforcement is the SharePoint/Graph permission layer: the service account is granted access to only specific folders. With delegated auth, what the kiosk can touch = app grant ∩ the signed-in account's own permissions.",
  "Auth is a public client (PKCE) — there is no client secret anywhere. A static site can't hold one; app-only access would require a backend.",
  "Browser hardening: GitHub Pages can't set response headers, so the build injects a strict Content-Security-Policy (scripts by 'self' + SHA-256 hash, no unsafe-inline; network limited to Microsoft login, Graph and SharePoint) and a no-referrer policy as <meta> tags, and the boot script hides the page if another site frames it. Header-only protections (HSTS, X-Frame-Options, nosniff, Permissions-Policy, COOP/COEP) need a host that sets headers.",
];

export const TECH_STACK = [
  "React 18 + TypeScript",
  "Vite (build + dev server)",
  "MSAL (@azure/msal-browser / -react) for Entra SSO",
  "Microsoft Graph (SharePoint document library)",
  "TanStack React Query (data fetching/caching)",
  "Tailwind CSS",
  "Vitest + React Testing Library (unit tests)",
];

export interface StructureItem {
  path: string;
  desc: string;
}

export const PROJECT_STRUCTURE: StructureItem[] = [
  { path: "vite-plugins/securityPolicy.ts", desc: "Build-time CSP + referrer meta tags, inline-script hashing, HTML comment stripping, masks library password-field literals that trip secret scanners" },
  { path: "src/main.tsx", desc: "Entry — QueryClient + Auth providers, mounts the app" },
  { path: "src/App.tsx", desc: "One-screen shell: Header + UploadView + Footer" },
  { path: "src/api/config.ts", desc: "USE_MOCK boundary, SharePoint/Entra env config, LIBRARIES list" },
  { path: "src/api/graph.ts", desc: "Authenticated Graph fetch (JSON + raw binary upload)" },
  { path: "src/api/library.ts", desc: "Folder list / file list / thumbnails / upload per library — mock + real branches" },
  { path: "src/auth/", desc: "MSAL config, provider, sign-in gate, sign-in page" },
  { path: "src/hooks/useLibrary.ts", desc: "useFolders / useFiles / useThumbnail / useUpload (React Query, keyed by library)" },
  { path: "src/hooks/useSelectedLibrary.ts", desc: "The library chosen on this device" },
  { path: "src/lib/librarySelection.ts", desc: "Persist the chosen library (localStorage)" },
  { path: "src/components/LibrarySelect.tsx", desc: "Header library dropdown + first-run “Choose a library” screen" },
  { path: "src/hooks/useTheme.ts", desc: "Light/dark theme state + live OS-preference tracking" },
  { path: "src/lib/theme.ts", desc: "Theme persistence + resolve/apply (light/dark/system)" },
  { path: "src/components/ThemeToggle.tsx", desc: "Footer Light/Dark switch" },
  { path: "src/components/Portal.tsx", desc: "Renders overlays into <body> so modals sit above everything" },
  { path: "src/components/CameraCapture.tsx", desc: "getUserMedia camera capture + file/gallery fallback" },
  { path: "src/components/NameImageModal.tsx", desc: "Name-the-photo dialog with dedupe + validation" },
  { path: "src/components/ImagePreviewModal.tsx", desc: "In-app full-screen image viewer with previous/next" },
  { path: "src/components/FileBrowser.tsx", desc: "“In this folder” as a thumbnail grid or list" },
  { path: "src/lib/fileView.ts", desc: "Remember grid/list view per device (localStorage)" },
  { path: "src/components/UploadQueue.tsx", desc: "Per-file upload progress / status / retry" },
  { path: "src/components/FolderPicker.tsx", desc: "Browse permitted folders (responsive grid)" },
  { path: "src/components/Breadcrumb.tsx", desc: "Full folder path trail; tap a crumb to jump up" },
  { path: "src/lib/device.ts", desc: "Touch-device detection (shows the gallery option on phones/tablets)" },
  { path: "src/lib/folderRules.ts", desc: "Kiosk navigation rules (locking, JOB-only, upload gating) — same for both libraries" },
  { path: "src/views/UploadView.tsx", desc: "The whole flow: navigate → capture → name → upload" },
  { path: "src/data/mockData.ts", desc: "Mock library (real local snapshot if present, else synthetic)" },
  { path: "src/data/changelog.ts", desc: "Version history (drives footer version + history modal)" },
  { path: "src/data/appInfo.ts", desc: "This Info content" },
  { path: "src/types/library.ts", desc: "LibraryFolder / LibraryFile / PendingUpload types" },
];

export interface EnvVar {
  name: string;
  desc: string;
}

export const ENV_VARS: EnvVar[] = [
  { name: "VITE_USE_MOCK", desc: "“false” = talk to real Graph; anything else = mock data" },
  { name: "VITE_AZURE_TENANT_ID", desc: "Entra tenant ID" },
  { name: "VITE_AZURE_CLIENT_ID", desc: "Entra SPA app registration client ID (needed for live mode)" },
  { name: "VITE_SP_SITE_ID", desc: "SharePoint site ID (PNW Repair Shop)" },
  { name: "VITE_SP_DRIVE_ID", desc: "Cooper Downstream drive ID (looked up by name if blank)" },
  { name: "VITE_SP_ROOT_FOLDER", desc: "Optional Cooper Downstream folder to start in (blank = library root)" },
  { name: "VITE_SP_SHOP_INFO_DRIVE_ID", desc: "PNW Repair shop info drive ID (looked up by name if blank)" },
  { name: "VITE_BASE_PATH", desc: "GitHub Pages base path, e.g. /<repo-name>/ (set by CI)" },
];

export const SHAREPOINT = {
  site: "PNW Repair Shop",
  siteUrl: "https://coopermachineryservices.sharepoint.com/sites/PNWRepairShop",
  library: "Cooper Downstream, PNW Repair shop info",
};
