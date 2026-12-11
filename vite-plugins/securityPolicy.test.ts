import { createHash } from "node:crypto";
import { hardenHtml, inlineScriptHashes, stripHtmlComments } from "./securityPolicy";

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
});
