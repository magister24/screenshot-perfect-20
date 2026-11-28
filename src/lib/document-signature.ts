export const reviewSignatureLabels = {
  reviewer_1: "Reviewer 1",
  reviewer_2: "Reviewer 2",
} as const;

export type ReviewSignatureRole = keyof typeof reviewSignatureLabels;

export function reviewSignatureRole(value: unknown): ReviewSignatureRole {
  return value === "reviewer_2" ? "reviewer_2" : "reviewer_1";
}

export function reviewCanBeVerified(status: unknown) {
  return status === "Approved" || status === "Completed" || status === "Verified";
}

export function invoiceSigner(items: unknown): string | undefined {
  const signer: unknown = Array.isArray(items) ? items[0]?.invoice_signer : undefined;
  return typeof signer === "string" && signer.trim() ? signer.trim() : undefined;
}

export function wordDocumentWithQr(html: string, pngDataUrl: string) {
  const boundary = "JurnalDeskDocumentBoundary";
  const base64 = (text: string) =>
    btoa(Array.from(new TextEncoder().encode(text), (byte) => String.fromCharCode(byte)).join(""));
  const wrap = (text: string) => text.match(/.{1,76}/g)?.join("\r\n") ?? "";
  return [
    "MIME-Version: 1.0",
    `Content-Type: multipart/related; type="text/html"; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: base64",
    "Content-Location: document.html",
    "",
    wrap(base64(html.replace(pngDataUrl, "signature.png"))),
    `--${boundary}`,
    "Content-Type: image/png",
    "Content-Transfer-Encoding: base64",
    "Content-Location: signature.png",
    "",
    wrap(pngDataUrl.slice("data:image/png;base64,".length)),
    `--${boundary}--`,
    "",
  ].join("\r\n");
}
