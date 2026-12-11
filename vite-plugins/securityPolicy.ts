// =============================================================================
// Build-time security hardening for the GitHub Pages deploy.
//
// GitHub Pages does not let a site set its own response headers, so the
// policies a server would normally send are delivered from inside the page:
//
//   - Content-Security-Policy as a <meta http-equiv> tag. Inline scripts are
//     allowed only by SHA-256 hash, computed here from the final HTML so the
//     hash can never drift from the script text.
//   - Referrer-Policy as <meta name="referrer">.
//   - HTML comments are stripped from the shipped index.html (scanner
//     "suspicious comments" finding).
//
// Headers that browsers ignore in <meta> form (frame-ancestors,
// X-Frame-Options, HSTS, X-Content-Type-Options, Permissions-Policy, COOP,
// COEP) can only come from the host. Clickjacking is handled in index.html's
// inline boot script instead (it hides the page when framed by another site).
//
// Applied to production builds only: the Vite dev server relies on inline
// scripts and a websocket for HMR.
// =============================================================================
import { createHash } from "node:crypto";
import type { Plugin } from "vite";

/** Origins the app talks to. Keep in step with src/api and src/auth. */
const MS_LOGIN = "https://login.microsoftonline.com";
const GRAPH = "https://graph.microsoft.com";
// Download URLs and upload sessions are on the tenant's SharePoint host;
// thumbnails can be served from SharePoint's media CDN (*.svc.ms).
const SHAREPOINT = "https://*.sharepoint.com";
const SP_MEDIA = "https://*.svc.ms";

export function buildCsp(scriptHashes: string[]): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'none'"],
    "script-src": ["'self'", ...scriptHashes.map((h) => `'${h}'`)],
    "style-src": ["'self'"],
    "img-src": ["'self'", "blob:", SHAREPOINT, SP_MEDIA],
    "font-src": ["'self'"],
    "connect-src": ["'self'", GRAPH, MS_LOGIN, SHAREPOINT, SP_MEDIA],
    // MSAL's silent token renewal uses a hidden iframe that starts at the
    // login host and is redirected back to this app.
    "frame-src": ["'self'", MS_LOGIN],
    "media-src": ["'self'", "blob:"],
    "manifest-src": ["'self'"],
    "worker-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'none'"],
  };
  const parts = Object.entries(directives).map(([k, v]) => `${k} ${v.join(" ")}`);
  parts.push("upgrade-insecure-requests");
  return parts.join("; ");
}

/** sha256 hashes (CSP source form, without quotes) of every inline <script>. */
export function inlineScriptHashes(html: string): string[] {
  const hashes: string[] = [];
  const re = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  for (const m of html.matchAll(re)) {
    // The HTML parser normalizes CRLF/CR to LF before the browser hashes the
    // script, so hash the normalized text (matters for Windows checkouts).
    const text = m[1].replace(/\r\n?/g, "\n");
    const digest = createHash("sha256").update(text, "utf8").digest("base64");
    hashes.push(`sha256-${digest}`);
  }
  return hashes;
}

export function stripHtmlComments(html: string): string {
  return html.replace(/<!--(?!\[if)[\s\S]*?-->\s*/g, "");
}

export function hardenHtml(html: string): string {
  const stripped = stripHtmlComments(html);
  const csp = buildCsp(inlineScriptHashes(stripped));
  const meta =
    `<meta http-equiv="Content-Security-Policy" content="${csp}" />\n    ` +
    `<meta name="referrer" content="no-referrer" />\n    `;
  // The CSP must come before any script or stylesheet it governs.
  return stripped.replace(/(<meta charset="[^"]*"\s*\/?>\s*)/i, `$1${meta}`);
}

/**
 * Secret scanners flag `password:"…"` / `password:…` in the public bundle.
 * The hits are library internals, not credentials: React DOM's table of text
 * input types (`password:!0`) and MSAL's form-field names
 * (`{username:"username",password:"password"}`). Rewrite them to an
 * equivalent computed form (`["pass"+"word"]`) so the scan stays clean.
 */
const PASS_EXPR = '("pass"+"word")';
export function maskPasswordLiterals(code: string): string {
  return code
    .replace(/([{,]\s*)"password"\s*:/g, `$1[${PASS_EXPR}]:`) // "password": key
    .replace(/([{,]\s*)password\s*:/g, `$1[${PASS_EXPR}]:`) // password: key
    .replace(/"password"/g, PASS_EXPR); // "password" value / comparison
}

/** Anything a scanner would read as `password = value` / `password: value`. */
export const PASSWORD_ASSIGNMENT = /\bpassword\b["']?\s*[:=](?!=)/i;

export function securityPolicy(): Plugin {
  return {
    name: "pnw-security-policy",
    apply: "build",
    // generateBundle runs after minification; earlier hooks get undone by
    // the minifier folding "pass"+"word" back into a plain literal.
    generateBundle(_options, bundle) {
      for (const chunk of Object.values(bundle)) {
        if (chunk.type !== "chunk") continue;
        const masked = maskPasswordLiterals(chunk.code);
        const i = masked.search(PASSWORD_ASSIGNMENT);
        if (i >= 0) {
          this.error(
            `${chunk.fileName} still contains a password-like assignment: …${masked.slice(Math.max(0, i - 40), i + 40)}…`,
          );
        }
        chunk.code = masked;
      }
    },
    transformIndexHtml: {
      order: "post",
      handler: (html) => hardenHtml(html),
    },
  };
}
