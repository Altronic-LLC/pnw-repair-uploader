// =============================================================================
// Navigation rules for the kiosk. The library is large and shared, but this
// device should only ever reach the photo folders under open jobs. These pure
// functions encode that policy so it's testable and lives in one place.
//
// NOTE: this is UX gating, not security. Real access is still enforced by the
// service account's SharePoint permissions. This just shapes the navigation.
//
// The same policy applies to every library the app offers. Only the name of
// the top-level jobs folder differs ("_OPEN JOBS" in Cooper Downstream, "Open
// Jobs" in PNW Repair shop info), so each function takes it as `openJobs`
// (see LibraryDef.openJobsFolder). It's matched case-insensitively.
// =============================================================================

/** Cooper Downstream's jobs folder — the default when none is passed. */
export const OPEN_JOBS_FOLDER = "_OPEN JOBS";
// The per-job photo folder. Matched case-insensitively — in the real library
// it's named "Job", but tolerate "JOB"/"job" too.
export const JOB_FOLDER = "JOB";

function segments(path: string): string[] {
  return path ? path.split("/") : [];
}

function isOpenJobs(name: string | undefined, openJobs: string): boolean {
  return name != null && name.toUpperCase() === openJobs.toUpperCase();
}

function isJobFolder(name: string): boolean {
  return name.toUpperCase() === JOB_FOLDER;
}

/**
 * Template/system folders inside _OPEN JOBS use a leading underscore to sort
 * themselves to the top (e.g. "_New Job Documents", "_New Order Packet").
 * They aren't actual jobs, so they're hidden from the job list.
 */
function isTemplateFolder(name: string): boolean {
  return name.startsWith("_");
}

/**
 * Whether `path` is inside a job's "Job" folder (or deeper). Because a job
 * folder only ever exposes its "Job" child, any path three or more levels
 * under _OPEN JOBS is inside "Job". This is where files show and uploads are
 * allowed.
 */
export function isInsideJob(path: string, openJobs = OPEN_JOBS_FOLDER): boolean {
  const s = segments(path);
  return isOpenJobs(s[0], openJobs) && s.length >= 3;
}

/**
 * Filter which folders to display when viewing `parentPath`:
 *  - Root: every top-level folder (the non-_OPEN JOBS ones are shown but
 *    locked — see isFolderLocked — not hidden).
 *  - Inside _OPEN JOBS: every job folder (all of them), minus the "_"-prefixed
 *    template folders.
 *  - Inside a job folder (one level under _OPEN JOBS): ONLY the "JOB" folder.
 *  - Inside "JOB" and deeper: every folder.
 *  - Anywhere outside _OPEN JOBS (not normally reachable): nothing.
 */
export function visibleFolders<T extends { name: string }>(
  parentPath: string,
  folders: T[],
  openJobs = OPEN_JOBS_FOLDER,
): T[] {
  const s = segments(parentPath);
  if (s.length === 0) return folders; // root — locked items handled separately
  if (!isOpenJobs(s[0], openJobs)) return []; // outside open jobs
  if (s.length === 1) return folders.filter((f) => !isTemplateFolder(f.name)); // _OPEN JOBS → all jobs, minus templates
  if (s.length === 2) return folders.filter((f) => isJobFolder(f.name)); // job → JOB only
  return folders; // inside JOB or deeper → all
}

/**
 * Whether a folder shown at the ROOT is locked (greyed, not clickable). Only
 * _OPEN JOBS is accessible at the root. Below the root nothing is locked —
 * visibility is controlled by visibleFolders instead.
 */
export function isFolderLocked(
  parentPath: string,
  folderName: string,
  openJobs = OPEN_JOBS_FOLDER,
): boolean {
  if (segments(parentPath).length !== 0) return false;
  return !isOpenJobs(folderName, openJobs);
}

/**
 * Whether uploading (the camera button) is allowed at `path` — only once
 * inside a job's "Job" folder or deeper.
 */
export function canUploadHere(path: string, openJobs = OPEN_JOBS_FOLDER): boolean {
  return isInsideJob(path, openJobs);
}

/**
 * Whether the file list shows at `path` — only inside "Job" and deeper. At the
 * job-folder level we show only the "Job" folder and no files.
 */
export function showFilesHere(path: string, openJobs = OPEN_JOBS_FOLDER): boolean {
  return isInsideJob(path, openJobs);
}

