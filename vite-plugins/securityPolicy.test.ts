import { createHash } from "node:crypto";
import {
  PASSWORD_ASSIGNMENT,
  hardenHtml,
  inlineScriptHashes,
  maskPasswordLiterals,
  stripHtmlComments,
} from "./securityPolicy";

const SCRIPT = "\n  console.log(1);\n";
const HTML = `<!doctype html><html><head>
    <meta charset="UTF-8" />
    <!-- a comment -->
    <script>${SCRIPT}</script>
    <script type="module" src="/assets/index.js"></script>
  </head><body></body></html>`;

describe("securityPolicy", () => {
  it("hashes only inline scripts", () => {
    const expected = createHash("sha256").update(SCRIPT).digest("base64");
    expect(inlineScriptHashes(HTML)).toEqual([`sha256-${expected}`]);
  });

  it("hashes CRLF scripts the way the browser does (LF-normalized)", () => {
    const crlf = HTML.replace(/\n/g, "\r\n");
    expect(inlineScriptHashes(crlf)).toEqual(inlineScriptHashes(HTML));
  });

  it("strips HTML comments", () => {
    expect(stripHtmlComments(HTML)).not.toContain("<!--");
  });

  it("injects CSP and referrer meta right after charset", () => {
    const out = hardenHtml(HTML);
    const csp = out.indexOf('http-equiv="Content-Security-Policy"');
    expect(csp).toBeGreaterThan(out.indexOf("charset"));
    expect(csp).toBeLessThan(out.indexOf("<script"));
    expect(out).toContain('<meta name="referrer" content="no-referrer" />');
    expect(out).toMatch(/script-src 'self' 'sha256-[^']+'/);
    expect(out).toContain("style-src 'self';");
    expect(out).not.toContain("unsafe-inline");
    expect(out).not.toContain("a comment");
  });

  it("masks password-like literals without changing behaviour", () => {
    const src =
      'var a={email:!0,password:!0,tel:!0},b={username:"username",password:"password"},c={"password":1};' +
      'var d=t.type==="password";';
    const out = maskPasswordLiterals(src);
    expect(out).not.toMatch(PASSWORD_ASSIGNMENT);
    expect(out).not.toContain('"password"');
    const run = (code: string, type: string) =>
      new Function("t", `${code} return [a.password,b.password,c.password,d];`)({ type });
    expect(run(out, "password")).toEqual(run(src, "password"));
    expect(run(out, "text")).toEqual(run(src, "text"));
  });
});
