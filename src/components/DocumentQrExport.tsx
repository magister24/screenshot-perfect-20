import { useEffect, useRef, useState, type ReactNode } from "react";
import { Download, QrCode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getDocumentQrToken } from "@/lib/document-signing.functions";
import { wordDocumentWithQr } from "@/lib/document-signature";

type DocumentQrExportProps = {
  kind: "loa" | "invoice" | "review";
  id: string;
  filename: string;
  signer: string;
  signingRole: string;
  loaToken?: string;
  draft?: boolean;
  children: ReactNode;
};

export function DocumentQrExport({
  kind,
  id,
  filename,
  signer,
  signingRole,
  loaToken,
  draft,
  children,
}: DocumentQrExportProps) {
  const documentRef = useRef<HTMLElement>(null);
  const [qr, setQr] = useState<{ url: string; image: string }>();
  const [error, setError] = useState("");

  useEffect(() => {
    if (draft) return;
    let cancelled = false;
    async function prepare() {
      const token = kind === "loa" ? loaToken : await getDocumentQrToken({ data: { kind, id } });
      if (!token) throw new Error("Token verifikasi dokumen belum tersedia.");
      const url = new URL(`/verify/${encodeURIComponent(token)}`, window.location.origin).href;
      const { toDataURL } = await import("qrcode");
      const image = await toDataURL(url, { width: 384, margin: 3, errorCorrectionLevel: "M" });
      const qrImage = new Image();
      qrImage.src = image;
      await qrImage.decode();
      if (!cancelled) setQr({ url, image });
    }
    void prepare().catch((reason: unknown) => {
      if (!cancelled)
        setError(reason instanceof Error ? reason.message : "QR verifikasi gagal dibuat.");
    });
    return () => {
      cancelled = true;
    };
  }, [kind, id, loaToken, draft]);

  function downloadWord() {
    if (!documentRef.current) return;
    const html =
      '<!doctype html><html><head><meta charset="utf-8"></head><body>' +
      documentRef.current.outerHTML +
      "</body></html>";
    const content = qr ? wordDocumentWithQr(html, qr.image) : html;
    const url = URL.createObjectURL(new Blob([content], { type: "application/msword" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.replace(/[\\/:*?"<>|]/g, "-") + ".doc";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <article
        ref={documentRef}
        className="print-document"
        style={{
          color: "#171717",
          background: "#fff",
          fontFamily: "Georgia, serif",
          lineHeight: 1.5,
          padding: "1rem",
          overflowWrap: "anywhere",
        }}
      >
        {children}
        <footer
          style={{
            marginTop: "1.75rem",
            paddingTop: "1rem",
            borderTop: "1px solid #aaa",
            breakInside: "avoid",
            textAlign: "right",
          }}
        >
          <p style={{ fontWeight: 700 }}>{signingRole}</p>
          {qr && (
            <a href={qr.url} target="_blank" rel="noreferrer" aria-label="Verifikasi penandatangan">
              <img
                src={qr.image}
                width={112}
                height={112}
                alt={`Kode QR verifikasi ${signingRole}`}
                style={{
                  display: "inline-block",
                  margin: "0.25rem 0",
                  width: "112px",
                  height: "112px",
                }}
              />
            </a>
          )}
          <p>{signer}</p>
          {draft && <p>DRAF · Belum disahkan</p>}
        </footer>
      </article>
      {!draft && !qr && (
        <p className="no-print text-sm" role={error ? "alert" : "status"}>
          {error || "Menyiapkan QR verifikasi…"}
        </p>
      )}
      <div className="no-print flex flex-wrap justify-end gap-2">
        {qr && (
          <Button asChild variant="outline">
            <a href={qr.url} target="_blank" rel="noreferrer">
              <QrCode /> Verifikasi
            </a>
          </Button>
        )}
        <Button type="button" variant="outline" disabled={!draft && !qr} onClick={downloadWord}>
          <Download /> Unduh DOC
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!draft && !qr}
          onClick={() => window.print()}
        >
          Cetak / simpan PDF
        </Button>
      </div>
    </>
  );
}
