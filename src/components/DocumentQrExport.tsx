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
  signatureDate?: string;
  draft?: boolean;
  exportDisabled?: boolean;
  children: ReactNode;
  afterSignature?: ReactNode;
};

export function DocumentQrExport({
  kind,
  id,
  filename,
  signer,
  signingRole,
  loaToken,
  signatureDate,
  draft,
  exportDisabled = false,
  children,
  afterSignature,
}: DocumentQrExportProps) {
  const documentRef = useRef<HTMLElement>(null);
  const [generatedQr, setQr] = useState<{ url: string; image: string }>();
  const qr = draft ? undefined : generatedQr;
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

  function buildDocumentHtml() {
    if (!documentRef.current) return "";
    return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
      '@page{size:letter portrait;margin:0}' +
      'html,body{width:8.5in;min-height:11in;margin:0;padding:0;background:#fff;color:#171717;font-family:"Times New Roman",Times,serif}' +
      '*,*::before,*::after{box-sizing:border-box}' +
      '.journal-export-document,.journal-export-document *{font-family:"Times New Roman",Times,serif!important;font-size:11px!important;line-height:1.4!important}' +
      '.print-document,.reference-document-sheet{display:block;width:8.5in!important;max-width:8.5in!important;min-height:11in;margin:0!important;padding:1rem!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:#fff!important;overflow:visible!important}' +
      'table{width:100%;border-collapse:collapse;break-inside:auto}tr,td,th{break-inside:avoid;page-break-inside:avoid}' +
      'img{max-width:100%;height:auto}' +
      '</style></head><body>' + documentRef.current.outerHTML + '</body></html>';
  }

  function downloadWord() {
    if (!documentRef.current) return;
    const html = buildDocumentHtml();
    const content = qr ? wordDocumentWithQr(html, qr.image) : html;
    const url = URL.createObjectURL(new Blob([content], { type: "application/msword" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename.replace(/[\\/:*?"<>|]/g, "-") + ".doc";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function printDocument() {
    if (!documentRef.current) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setError("Jendela cetak diblokir browser. Izinkan pop-up lalu coba lagi.");
      return;
    }
    printWindow.document.open();
    printWindow.document.write(buildDocumentHtml());
    printWindow.document.close();
    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
    };
  }

  return (
    <>
      <article
        ref={documentRef}
        className="journal-export-document print-document reference-document-sheet"
        style={{
          color: "#171717",
          background: "#fff",
          fontFamily: '"Times New Roman", Times, serif',
          fontSize: "11px",\n          lineHeight: 1.4,
          padding: kind === "loa" ? "1rem clamp(1rem, 4vw, 2rem)" : "1rem",
          overflowWrap: "anywhere",
        }}
      >
        {children}
        <footer
          style={{
            marginTop: kind === "loa" ? "1rem" : "1.75rem",
            paddingTop: kind === "loa" ? 0 : "1rem",
            borderTop: kind === "loa" ? 0 : "1px solid #aaa",
            breakInside: "avoid",
            textAlign: kind === "loa" ? "left" : "right",
            ...(kind === "loa"
              ? {
                  marginLeft: "54%",
                  fontFamily: '"Times New Roman", Times, serif',
                  fontSize: "11px",
                  lineHeight: 1.2,
                }
              : {}),
          }}
        >
          {signatureDate && <p style={{ marginBottom: "0.35rem" }}>{signatureDate}</p>}
          <p style={{ fontWeight: kind === "loa" ? 400 : 700 }}>
            {signingRole}
            {kind === "loa" ? "," : ""}
          </p>
          {qr && (
            <a href={qr.url} target="_blank" rel="noreferrer" aria-label="Verifikasi penandatangan">
              <img
                src={qr.image}
                width={kind === "loa" ? 88 : 112}
                height={kind === "loa" ? 88 : 112}
                alt={`Kode QR verifikasi ${signingRole}`}
                style={{
                  display: "inline-block",
                  margin: "0.25rem 0",
                  width: kind === "loa" ? "88px" : "112px",
                  height: kind === "loa" ? "88px" : "112px",
                }}
              />
            </a>
          )}
          <p>{signer}</p>
          {draft && <p>DRAF · Belum disahkan</p>}
        </footer>
        {afterSignature}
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
        <Button
          type="button"
          variant="outline"
          disabled={exportDisabled || (!draft && !qr)}
          onClick={downloadWord}
        >
          <Download /> Unduh DOC
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={exportDisabled || (!draft && !qr)}
          onClick={printDocument}
        >
          Cetak / simpan PDF
        </Button>
      </div>
    </>
  );
}
