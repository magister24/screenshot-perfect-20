import { useRef, type CSSProperties } from "react";
import { formatIdr } from "@/lib/journal-domain";
import { invoiceSubtotal, invoiceTotal, readManualTemplateItems } from "./ManualTemplateItems";
import { Button } from "@/components/ui/button";

const layouts = {
  review: {
    name: "Review naskah",
    title: "LEMBAR REVIEW NASKAH",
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
    title: "LETTER OF ACCEPTANCE",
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
    { key: "body", label: layout.bodyLabel, placeholder: layout.body },
    { key: "signatory", label: "Nama penandatangan", placeholder: "Nama penandatangan" },
  ];
}

export function ManualTemplateDocument({
  type,
  values,
  journalName,
  exportName,
}: {
  type: unknown;
  values: Record<string, unknown>;
  journalName: string | undefined;
  exportName?: string;
}) {
  const documentRef = useRef<HTMLElement>(null);
  const layout = templateLayout(type);
  const fields = manualTemplateFields(type);
  const { questions, invoiceItems } = readManualTemplateItems(type, values);
  const value = (key: string) => {
    const input = values[key];
    return typeof input === "string" && input.trim()
      ? input.trim()
      : (key === "journal" ? journalName : undefined) ||
          fields.find((field) => field.key === key)?.placeholder;
  };
  const details = [fields[2]!, fields[3]!, ...fields.slice(4, 4 + layout.fields.length)];

  function downloadWord() {
    if (!documentRef.current || !exportName) return;
    const html =
      '<!doctype html><html><head><meta charset="utf-8"></head><body>' +
      documentRef.current.outerHTML +
      "</body></html>";
    const url = URL.createObjectURL(new Blob([html], { type: "application/msword" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = exportName.replace(/[\\/:*?"<>|]/g, "-") + ".doc";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <>
      <article
        ref={documentRef}
        className="print-document min-w-0 rounded-md border bg-white text-black"
        style={{
          padding: "2rem",
          fontFamily: "Georgia, serif",
          lineHeight: 1.6,
          overflowWrap: "anywhere",
        }}
      >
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
        {(type === "review" || type === "loa") && questions.length > 0 && (
          <section style={{ marginBottom: "1.5rem" }}>
            <h4 style={{ fontWeight: 700 }}>
              {type === "review" ? "Pertanyaan review" : "Poin konfirmasi LoA"}
            </h4>
            <ol style={{ listStyle: "decimal", paddingLeft: "1.5rem" }}>
              {questions.map((question, index) => (
                <li
                  key={index}
                  style={{ marginBottom: "0.75rem", breakInside: "avoid", whiteSpace: "pre-wrap" }}
                >
                  {question || "Pertanyaan"}
                  <p style={{ borderBottom: "1px solid #aaa", paddingBottom: "0.25rem" }}>
                    Jawaban:
                  </p>
                </li>
              ))}
            </ol>
          </section>
        )}
        {type === "invoice" && (
          <InvoiceTemplateTable
            items={invoiceItems}
            legacyTotal={
              invoiceItems.every((item) => item.unitPrice === "") &&
              typeof values["detail2"] === "string"
                ? values["detail2"]
                : ""
            }
          />
        )}
        <h4 style={{ fontWeight: 700 }}>{layout.bodyLabel}</h4>
        <p style={{ whiteSpace: "pre-wrap" }}>{value("body")}</p>
        <footer style={{ marginTop: "2rem", textAlign: "right", breakInside: "avoid" }}>
          <p>Penandatangan</p>
          <p style={{ marginTop: "1rem", fontWeight: 700 }}>{value("signatory")}</p>
        </footer>
      </article>
      {exportName && (
        <div className="no-print flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={downloadWord}>
            Unduh DOC
          </Button>
          <Button type="button" variant="outline" onClick={() => window.print()}>
            Cetak / simpan PDF
          </Button>
        </div>
      )}
    </>
  );
}

const invoiceCell: CSSProperties = {
  border: "1px solid #777",
  padding: "0.4rem",
  verticalAlign: "top",
};
const invoiceNumberCell: CSSProperties = { ...invoiceCell, textAlign: "right" };

function InvoiceTemplateTable({
  items,
  legacyTotal,
}: {
  items: ReturnType<typeof readManualTemplateItems>["invoiceItems"];
  legacyTotal: string;
}) {
  return (
    <table
      aria-label="Rincian biaya invoice"
      style={{
        width: "100%",
        borderCollapse: "collapse",
        marginBottom: "1.5rem",
        fontSize: "0.9em",
      }}
    >
      <thead style={{ backgroundColor: "#f1f1f1" }}>
        <tr>
          <th scope="col" style={invoiceCell}>
            No.
          </th>
          <th scope="col" style={{ ...invoiceCell, textAlign: "left" }}>
            Uraian
          </th>
          <th scope="col" style={invoiceNumberCell}>
            Jumlah
          </th>
          <th scope="col" style={invoiceNumberCell}>
            Harga satuan
          </th>
          <th scope="col" style={invoiceNumberCell}>
            Subtotal
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((item, index) => (
          <tr key={index} style={{ breakInside: "avoid" }}>
            <td style={invoiceCell}>{index + 1}</td>
            <td style={invoiceCell}>{item.description || "Uraian biaya"}</td>
            <td style={invoiceNumberCell}>{item.quantity || "—"}</td>
            <td style={invoiceNumberCell}>
              {item.unitPrice ? formatIdr(Number(item.unitPrice)) : "—"}
            </td>
            <td style={invoiceNumberCell}>
              {item.unitPrice ? formatIdr(invoiceSubtotal(item)) : "—"}
            </td>
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr>
          <th scope="row" colSpan={4} style={invoiceNumberCell}>
            Total
          </th>
          <td style={{ ...invoiceNumberCell, fontWeight: 700 }}>
            {legacyTotal ||
              (items.some((item) => item.unitPrice !== "") ? formatIdr(invoiceTotal(items)) : "—")}
          </td>
        </tr>
      </tfoot>
    </table>
  );
}
