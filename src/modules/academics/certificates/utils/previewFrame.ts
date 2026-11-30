/* How a school-authored document (certificate, report card) is framed on screen (AR-C2A-7).
   The API already cuts the HTML down to layout and text and sends it with this policy; the
   frame adds the policy again for documents from an older server, so the promise holds:
   nothing is loaded from the internet and no script runs, in the preview as in the PDF. */

/* Inline styles, embedded (data:) images and fonts; nothing else */
export const DOCUMENT_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:";

/* Never "allow-scripts": with allow-same-origin it would run the document's script as the app.
   allow-same-origin stays so the frame's height can be read (multi-page report cards). */
export const PREVIEW_SANDBOX = "allow-same-origin";

const META = `<meta http-equiv="Content-Security-Policy" content="${DOCUMENT_CSP}">`;

/* The document with the policy as the first thing in its head (before any style or image);
   left as it is when it already carries one */
export function withDocumentCsp(html: string): string {
  if (/<meta\s+http-equiv=["']?content-security-policy/i.test(html)) return html;
  const head = /<head(\s[^>]*)?>/i.exec(html);
  if (head) return html.slice(0, head.index + head[0].length) + META + html.slice(head.index + head[0].length);
  const doctype = /^\s*<!doctype[^>]*>/i.exec(html);
  if (doctype) return doctype[0] + `<head>${META}</head>` + html.slice(doctype[0].length);
  return `<head>${META}</head>` + html;
}
