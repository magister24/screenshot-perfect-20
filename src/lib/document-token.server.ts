const encoder = new TextEncoder();
const tokenPattern = /^(invoice|reviewer_1|reviewer_2)\.([A-Za-z0-9_-]{1,72})\.([0-9a-f]{64})$/;
type TokenKind = "invoice" | "reviewer_1" | "reviewer_2";

async function signingKey() {
  const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!secret) throw new Error("Kunci server untuk verifikasi dokumen belum tersedia.");
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

function signatureMessage(kind: string, id: string) {
  return encoder.encode(`jurnaldesk:verification:v1:${kind}:${id}`);
}

export async function makeDocumentToken(kind: TokenKind, id: string) {
  const signature = await crypto.subtle.sign(
    "HMAC",
    await signingKey(),
    signatureMessage(kind, id),
  );
  const hex = Array.from(new Uint8Array(signature), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return `${kind}.${id}.${hex}`;
}

export async function readDocumentToken(token: string) {
  const match = tokenPattern.exec(token);
  if (!match) return null;
  const [, kind, id, hex] = match;
  if ((kind !== "invoice" && kind !== "reviewer_1" && kind !== "reviewer_2") || !id || !hex)
    return null;
  const bytes = Uint8Array.from(hex.match(/../g) ?? [], (pair) => Number.parseInt(pair, 16));
  const valid = await crypto.subtle.verify(
    "HMAC",
    await signingKey(),
    bytes,
    signatureMessage(kind, id),
  );
  return valid ? { kind, id } : null;
}
