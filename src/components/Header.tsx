import { useIsAuthenticated, useMsal } from "@azure/msal-react";
import { LogIn, LogOut } from "lucide-react";
import { USE_MOCK, type LibraryDef, type LibraryId } from "@/api/config";
import { LibrarySelect } from "@/components/LibrarySelect";
import { graphScopes } from "@/auth/msalConfig";
import { useCurrentUser } from "@/hooks/useCurrentUser";

interface HeaderProps {
  library: LibraryDef | undefined;
  onSelectLibrary: (id: LibraryId) => void;
}

/**
 * Top bar: app name + signed-in account, the library dropdown, and the
 * sign-in/out control (top right). On narrow screens the dropdown drops to its
 * own full-width row.
 */
export function Header({ library, onSelectLibrary }: HeaderProps) {
  const user = useCurrentUser();
  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border px-4 py-3">
      <div className="min-w-0 flex-1 sm:flex-none">
        <div className="text-sm font-bold tracking-tight">PNW Repair Uploader</div>
        <div className="truncate text-xs text-fg-subtle">{user.name}</div>
      </div>
      <div className="order-last w-full sm:order-none sm:w-64 sm:flex-1 md:max-w-xs">
        <LibrarySelect value={library} onChange={onSelectLibrary} />
      </div>
      <div className="sm:ml-auto">
        <AccountControl />
      </div>
    </header>
  );
}

/** Bordered button shared by every account state. */
const BTN_CLASS =
  "inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-fg-muted transition-colors hover:border-fg-faint hover:text-fg disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-border disabled:hover:text-fg-muted";

function AccountControl() {
  // Mock mode never mounts MSAL, so we can't (and needn't) call its hooks.
  // Show the control disabled so the kiosk layout matches production.
  if (USE_MOCK) {
    return (
      <button type="button" disabled title="Sign-out is unavailable in demo mode" className={BTN_CLASS}>
        <LogOut className="h-4 w-4" />
        Sign out
      </button>
    );
  }
  // eslint-disable-next-line react-hooks/rules-of-hooks -- USE_MOCK is a
  // build-time constant; hook order is stable within a given build.
  return <RealAccountControl />;
}

function RealAccountControl() {
  const { instance } = useMsal();
  const isAuthenticated = useIsAuthenticated();

  if (isAuthenticated) {
    return (
      <button
        type="button"
        onClick={() => void instance.logoutRedirect()}
        className={BTN_CLASS}
      >
        <LogOut className="h-4 w-4" />
        Sign out
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={() => void instance.loginRedirect({ scopes: graphScopes })}
      className={BTN_CLASS}
    >
      <LogIn className="h-4 w-4" />
      Sign in
    </button>
  );
}
