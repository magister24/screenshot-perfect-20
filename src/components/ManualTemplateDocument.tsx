import { loaJournalManagerRole } from "@/lib/loa-signatory";
import { InvoiceExportLetter } from "./InvoiceExportLetter";
import { PeerReviewExportForm } from "./PeerReviewExportForm";
import { LoaExportLetter } from "./LoaExportLetter";
import { useRef, useState } from "react";
import { invoiceTotal, readManualTemplateItems } from "./ManualTemplateItems";
import { Button } from "@/components/ui/button";
import { JournalLetterhead, JournalWatermark, useJournalLogoUrl } from "./JournalLetterhead";
import type { JournalWorkspaceData } from "@/lib/journal-domain";

const layouts = {
  review: {
    name: "Review naskah",
    title: "FORMULIR REVIEW ARTIKEL/ARTICLE REVIEW FORM",
    fields: [
      ["Judul artikel", "Judul naskah yang ditinjau"],
      ["Reviewer", "Nama reviewer"],
      ["Rekomendasi", "Terima / revisi / tolak"],
    ],
    bodyLabel: "Catatan review",
    body: "Ringkas kontribusi naskah, jelaskan temuan utama, dan berikan saran perbaikan.",
  },
  invoice: {
    name: "Invoice APC",
    title: "INVOICE ARTICLE PROCESSING CHARGE",
    fields: [
      ["Ditagihkan kepada", "Nama penulis atau institusi"],
      ["Judul artikel", "Judul naskah"],
    ],
    bodyLabel: "Instruksi pembayaran",
    body: "Cantumkan referensi invoice saat melakukan pembayaran.",
  },
  loa: {
    name: "Letter of Acceptance",
    title: "SURAT PENERIMAAN ARTIKEL",
    fields: [
      ["Judul artikel", "Judul naskah yang diterima"],
      ["Penulis", "Nama penulis"],
      ["Edisi", "Volume, nomor, dan tahun terbit"],
    ],
    bodyLabel: "Pernyataan penerimaan",
    body: "Dengan ini kami menyatakan bahwa naskah tersebut telah diterima untuk diterbitkan pada jurnal kami.",
  },
  certificate: {
    name: "Sertifikat",
    title: "SERTIFIKAT",
    fields: [
      ["Penerima", "Nama penerima"],
      ["Kegiatan", "Nama kegiatan"],
      ["Peran", "Peran penerima"],
    ],
    bodyLabel: "Pernyataan",
    body: "Sertifikat diberikan sebagai penghargaan atas kontribusi yang diberikan.",
  },
};

export const defaultTemplateTypes = ["review", "invoice", "loa"] as const;

export function templateLayout(type: unknown) {
  return typeof type === "string" && Object.hasOwn(layouts, type)
    ? layouts[type as keyof typeof layouts]
    : layouts.review;
}

export function manualTemplateFields(type: unknown) {
  const layout = templateLayout(type);
  return [
    { key: "heading", label: "Judul dokumen", placeholder: layout.title },
    { key: "journal", label: "Nama jurnal atau instansi", placeholder: "Nama jurnal" },
    { key: "number", label: "Nomor dokumen", placeholder: "Nomor dokumen" },
    { key: "date", label: "Tanggal", placeholder: "Tanggal dokumen" },
    ...layout.fields.map(([label, placeholder], index) => ({
      key: `detail${index}`,
      label,
      placeholder,
    })),
    ...(type === "review"
      ? [
          { key: "eIssn", label: "E-ISSN", placeholder: "" },
          { key: "revisionTime", label: "Waktu Revisi", placeholder: "" },
        ]
      : type === "loa"
        ? [
            { key: "affiliation", label: "Afiliasi", placeholder: "" },
            { key: "volume", label: "Volume", placeholder: "" },
            { key: "issue", label: "Nomor terbitan", placeholder: "" },
            { key: "doi", label: "DOI", placeholder: "" },
          ]
        : []),
    { key: "body", label: layout.bodyLabel, placeholder: layout.body },
    { key: "signatory", label: "Nama penandatangan", placeholder: "Nama penandatangan" },
  ];
}

export function ManualTemplateDocument({
  type,
  values,
  journalName,
  exportName,
  journal,
  settings = [],
}: {
  type: unknown;
  values: Record<string, unknown>;
  journalName: string | undefined;
  exportName?: string;
  journal?: JournalWorkspaceData["journals"][number];
  settings?: JournalWorkspaceData["settings"];
}) {
  const documentRef = useRef<HTMLElement>(null);
  const layout = templateLayout(type);
  const fields = manualTemplateFields(type);
  const { questions, invoiceItems } = readManualTemplateItems(type, values);
  const { logoUrl, loading: logoLoading, error: logoError, hasLogo } =
    useJournalLogoUrl(settings, journal?.id);
  const logoUnavailable = hasLogo && (logoLoading || Boolean(logoError));
  const [printError, setPrintError] = useState("");
  const value = (key: string) => {
    const input = values[key];
    return typeof input === "string" && input.trim()
      ? input.trim()
      : (key === "journal" ? journalName : undefined) ||
          fields.find((field) => field.key === key)?.placeholder;
  };
  const details = [fields[2]!, fields[3]!, ...fields.slice(4, 4 + layout.fields.length)];
  const isReferenceFormat = type === "review" || type === "loa" || type === "invoice";
  const entered = (key: string) => (typeof values[key] === "string" ? values[key].trim() : "");

  function downloadWord() {
    if (!documentRef.current || !exportName || logoUnavailable) return;
    const html =
      '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>@page{size:letter portrait;margin:0}html,body{margin:0;padding:0;background:#fff;color:#171717;font-family:"Times New Roman",Times,serif}.journal-export-document,.journal-export-document *{font-size:11px!important;line-height:1.4!important}.journal-export-document h1,.journal-export-document h2,.journal-export-document h3,.journal-export-document h4,.journal-export-document h5,.journal-export-document h6{font-size:12px!important;line-height:1.25!important}.reference-document-sheet{width:8.5in;min-height:11in;padding:.55in!important}.document-watermark{position:absolute!important;top:50%!important;left:50%!important;transform:translate(-50%,-50%)!important;width:min(68%,5.25in)!important;max-height:5.25in!important;opacity:.25!important;object-fit:contain!important;pointer-events:none!important}.document-content{position:relative;z-index:1}</style></head><body>' +
      documentRef.current.outerHTML +
      "</body></html>";
    const url = URL.createObjectURL(new Blob([html], { type: "application/msword" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = exportName.replace(/[\\/:*?"<>|]/g, "-") + ".doc";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function printDocument() {
    if (!documentRef.current || logoUnavailable) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setPrintError("Jendela cetak diblokir browser. Izinkan pop-up lalu coba lagi.");
      return;
    }
    setPrintError("");
    printWindow.onload = () => {
      printWindow.focus();
      printWindow.print();
    };
    printWindow.document.open();
    printWindow.document.write(
      '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>@page{size:letter portrait;margin:0}html,body{margin:0;padding:0;background:#fff;color:#171717;font-family:"Times New Roman",Times,serif}.journal-export-document,.journal-export-document *{font-size:11px!important;line-height:1.4!important}.journal-export-document h1,.journal-export-document h2,.journal-export-document h3,.journal-export-document h4,.journal-export-document h5,.journal-export-document h6{font-size:12px!important;line-height:1.25!important}.reference-document-sheet{width:8.5in;min-height:11in;padding:.55in!important}.document-watermark{position:absolute!important;top:50%!important;left:50%!important;transform:translate(-50%,-50%)!important;width:min(68%,5.25in)!important;max-height:5.25in!important;opacity:.25!important;object-fit:contain!important;pointer-events:none!important}.document-content{position:relative;z-index:1}table{width:100%;border-collapse:collapse;break-inside:auto}tr,td,th{break-inside:avoid;page-break-inside:avoid}</style></head><body>' +
        documentRef.current.outerHTML +
        "</body></html>",
    );
    printWindow.document.close();
  }

  return (
    <>
      <article
        ref={documentRef}
        className={`journal-export-document print-document min-w-0 bg-white text-black ${isReferenceFormat ? "reference-document-sheet" : "rounded-md border"}`}
        style={{
          position: "relative",
          isolation: "isolate",
          padding: "2rem",
          fontSize: "11px",
          fontFamily: "Georgia, serif",
          lineHeight: 1.6,
          overflowWrap: "anywhere",
        }}
      >
        <style>{`.journal-export-document, .journal-export-document * { font-size: 11px !important; line-height: 1.4 !important; } .journal-export-document h1, .journal-export-document h2, .journal-export-document h3, .journal-export-document h4, .journal-export-document h5, .journal-export-document h6 { font-size: 12px !important; line-height: 1.25 !important; }`}</style>
        {isReferenceFormat && logoUrl && <JournalWatermark logoUrl={logoUrl} />}
        <div className="document-content" style={{ position: "relative", zIndex: 1 }}>
          <JournalLetterhead {...(journal ? { journal } : {})} settings={settings} />
          {type === "review" ? (
          <PeerReviewExportForm
            title={value("detail0") ?? ""}
            date={value("date") ?? ""}
            eIssn={entered("eIssn")}
            items={[]}
            questions={questions}
            comments={entered("body")}
            recommendation={entered("detail2")}
            revisionTime={entered("revisionTime") || "—"}
            heading={entered("heading") || templateLayout(type).title}
          />
          ) : type === "loa" ? (
          <LoaExportLetter
            number={value("number") ?? ""}
            journal={value("journal") ?? ""}
            title={value("detail0") ?? ""}
            authors={value("detail1") ?? ""}
            addressee=""
            affiliations={entered("affiliation")}
            volume={entered("volume") || entered("detail2")}
            issue={entered("issue")}
            doi={entered("doi")}
            heading={entered("heading") || templateLayout(type).title}
            {...(entered("body") ? { statement: entered("body") } : {})}
            questions={questions}
          />
          ) : type === "invoice" ? (
          <InvoiceExportLetter
            journal={value("journal") ?? ""}
            showJournalHeading={!journal}
            number={value("number") ?? ""}
            date={value("date") ?? ""}
            title={value("detail1") ?? ""}
            recipient={value("detail0") ?? ""}
            items={invoiceItems.map((item) => ({
              description: item.description,
              quantity: Number(item.quantity) || 1,
              unitPrice: item.unitPrice === "" ? null : Number(item.unitPrice),
            }))}
            total={
              invoiceItems.some((item) => item.unitPrice !== "") ? invoiceTotal(invoiceItems) : null
            }
            heading={value("heading") ?? "INVOICE TAGIHAN"}
            instructions={entered("body") || layout.body}
            legacyTotal={
              invoiceItems.every((item) => item.unitPrice === "") ? entered("detail2") : ""
            }
          />
          ) : (
          <>
            <header
              style={{ textAlign: "center", borderBottom: "2px solid #222", paddingBottom: "1rem" }}
            >
              <p style={{ fontWeight: 700, textTransform: "uppercase" }}>{value("journal")}</p>
              <h3 style={{ fontWeight: 700, fontSize: "1.25rem" }}>{value("heading")}</h3>
            </header>
            <dl style={{ margin: "1.5rem 0" }}>
              {details.map(({ key, label }) => (
                <div key={key} style={{ marginBottom: "0.5rem" }}>
                  <dt style={{ fontWeight: 700 }}>{label}</dt>
                  <dd>{value(key)}</dd>
                </div>
              ))}
            </dl>
            <h4 style={{ fontWeight: 700 }}>{layout.bodyLabel}</h4>
            <p style={{ whiteSpace: "pre-wrap" }}>{value("body")}</p>
          </>
          )}
          <footer style={{ marginTop: "2rem", textAlign: "right", breakInside: "avoid" }}>
            <p>{type === "loa" ? loaJournalManagerRole : "Penandatangan"}</p>
            <p style={{ marginTop: "1rem", fontWeight: 700 }}>
              {entered("signatory") ||
                (type === "review" ? entered("detail1") : "") ||
                "Nama penandatangan"}
            </p>
          </footer>
        </div>
      </article>
      {exportName && (
        <div className="no-print flex flex-wrap justify-end gap-2">
          {hasLogo && logoLoading && <p className="w-full text-sm" role="status">Memuat logo kop…</p>}
          {logoError && <p className="w-full text-sm text-destructive" role="alert">{logoError} Ekspor dinonaktifkan sampai logo dapat dimuat.</p>}
          {printError && <p className="w-full text-sm text-destructive" role="alert">{printError}</p>}
          <Button type="button" variant="outline" disabled={logoUnavailable} onClick={downloadWord}>
            Unduh DOC
          </Button>
          <Button type="button" variant="outline" disabled={logoUnavailable} onClick={printDocument}>
            Cetak / simpan PDF
          </Button>
        </div>
      )}
    </>
  );
}
