import type { CSSProperties } from "react";

export type InvoiceExportItem = {
  description: string;
  quantity: number;
  unitPrice: number | null;
};

const cell: CSSProperties = {
  border: "1px solid #222",
  padding: "0.15rem 0.3rem",
  verticalAlign: "top",
};
const rightCell: CSSProperties = { ...cell, textAlign: "right", whiteSpace: "nowrap" };

export function InvoiceExportLetter({
  journal,
  publisher,
  address,
  email,
  website,
  phone,
  number,
  date,
  recipient,
  affiliation,
  title,
  edition,
  items,
  total,
  currency = "IDR",
  bankInfo,
  dueDate,
  paid,
  remaining,
  instructions,
  variant = "bill",
  paidDate,
  paymentReference,
  cancelled = false,
  heading,
  legacyTotal,
  subtotal,
  tax,
  discount,
}: {
  journal: string;
  publisher?: string | undefined;
  address?: string | undefined;
  email?: string | undefined;
  website?: string | undefined;
  phone?: string | undefined;
  number: string;
  date: string;
  recipient: string;
  affiliation?: string | undefined;
  title: string;
  edition?: string | undefined;
  items: InvoiceExportItem[];
  total: number | null;
  currency?: string;
  bankInfo?: string | undefined;
  dueDate?: string | undefined;
  paid?: number | undefined;
  remaining?: number | undefined;
  instructions?: string | undefined;
  variant?: "bill" | "paid";
  paidDate?: string | undefined;
  paymentReference?: string | undefined;
  cancelled?: boolean;
  heading?: string;
  legacyTotal?: string;
  subtotal?: number | undefined;
  tax?: number | undefined;
  discount?: number | undefined;
}) {
  const symbol = currency === "IDR" ? "Rp" : currency;
  const formatter = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });
  const amount = (value: number | null) => (value === null ? "—" : formatter.format(value));
  const showQuantity = items.some((item) => item.quantity !== 1);
  const paidDocument = variant === "paid";
  const columnCount = showQuantity ? 5 : 4;
  const adjustments: [string, number | undefined][] =
    tax || discount
      ? [
          ["Subtotal", subtotal],
          ["Pajak", tax || undefined],
          ["Potongan", discount || undefined],
        ]
      : [];
  return (
    <div
      className="journal-export-document"
      style={{ fontFamily: '"Times New Roman", Times, serif', fontSize: "11px", lineHeight: 1.4 }}
    >
      <style>{`.journal-export-document, .journal-export-document * { font-family: "Times New Roman", Times, serif !important; font-size: 11px !important; line-height: 1.4 !important; }`}</style>
      <header style={{ borderBottom: "1px solid #222", paddingBottom: "0.2rem" }}>
        <p style={{ fontWeight: 700 }}>{journal}</p>
        {publisher && <p>{publisher}</p>}
        {address && <p style={{ whiteSpace: "pre-wrap" }}>{address}</p>}
        {email && <p>E-mail : {email}</p>}
        {website && <p>Web : {website}</p>}
      </header>
      <h3 style={{ textAlign: "right", fontSize: "11pt", fontWeight: 700, margin: "0.25rem 0" }}>
        {heading || (paidDocument ? "INVOICE LUNAS" : "INVOICE TAGIHAN")}
      </h3>
      {cancelled && (
        <p style={{ color: "#a50000", fontWeight: 700, textAlign: "right" }}>DIBATALKAN</p>
      )}
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <tbody>
          <tr>
            <th scope="row" style={{ width: "5.5rem", fontWeight: 400, textAlign: "left" }}>
              Nomor
            </th>
            <td>: {number}</td>
            <td style={{ textAlign: "right", verticalAlign: "top" }}>{date}</td>
          </tr>
          <tr>
            <th scope="row" style={{ fontWeight: 400, textAlign: "left", verticalAlign: "top" }}>
              Perihal
            </th>
            <td colSpan={2}>
              : {paidDocument ? "Bukti Pelunasan Biaya Penerbitan" : "Biaya Penerbitan"}
              {edition && (
                <>
                  <br />
                  <span style={{ paddingLeft: "0.6rem" }}>{edition}</span>
                </>
              )}
            </td>
          </tr>
        </tbody>
      </table>
      <div style={{ marginTop: "1.55rem", marginBottom: "0.7rem" }}>
        <p>
          Kepada Yth. : <strong>{recipient || "Penulis"}</strong>
        </p>
        {affiliation && <p style={{ paddingLeft: "5.5rem" }}>{affiliation}</p>}
      </div>
      <p>Dengan hormat,</p>
      <p style={{ margin: "0.15rem 0 0.4rem" }}>
        Berkaitan dengan penerbitan naskah ilmiah Bapak/Ibu pada {journal}
        {edition ? `, ${edition},` : ","} dengan judul <strong>“{title}”</strong>,{" "}
        {paidDocument
          ? "kami menyatakan biaya penerbitan untuk naskah tersebut telah dilunasi dengan rincian berikut:"
          : cancelled
            ? "berikut rincian tagihan yang telah dibatalkan:"
            : "berikut rincian biaya penerbitan:"}
      </p>
      <table
        aria-label="Rincian biaya invoice"
        style={{
          width: "100%",
          borderCollapse: "collapse",
          margin: "0.35rem 0",
          fontSize: "11px",
        }}
      >
        <thead style={{ display: "table-header-group" }}>
          <tr>
            <th scope="col" style={{ ...cell, width: "8%" }}>
              No.
            </th>
            <th scope="col" style={cell}>
              Rincian
            </th>
            {showQuantity && (
              <th scope="col" style={cell}>
                Jumlah
              </th>
            )}
            <th scope="col" style={{ ...cell, width: "23%" }}>
              Harga Satuan ({symbol})
            </th>
            <th scope="col" style={{ ...cell, width: "23%" }}>
              Biaya Tagihan ({symbol})
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={index} style={{ breakInside: "avoid" }}>
              <td style={{ ...cell, textAlign: "center" }}>{index + 1}.</td>
              <td style={cell}>{item.description || "Rincian biaya"}</td>
              {showQuantity && <td style={rightCell}>{item.quantity}</td>}
              <td style={rightCell}>{amount(item.unitPrice)}</td>
              <td style={rightCell}>
                {amount(item.unitPrice === null ? null : item.quantity * item.unitPrice)}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          {adjustments.map(
            ([label, value]) =>
              value !== undefined && (
                <tr key={label}>
                  <th scope="row" colSpan={columnCount - 1} style={rightCell}>
                    {label}
                  </th>
                  <td style={rightCell}>{amount(value)}</td>
                </tr>
              ),
          )}
          <tr>
            <th scope="row" colSpan={columnCount - 1} style={rightCell}>
              Total Tagihan
            </th>
            <td style={{ ...rightCell, fontWeight: 700 }}>{legacyTotal || amount(total)}</td>
          </tr>
          {paid !== undefined && paid > 0 && (
            <>
              <tr>
                <th scope="row" colSpan={columnCount - 1} style={rightCell}>
                  Pembayaran diterima
                </th>
                <td style={rightCell}>{amount(paid)}</td>
              </tr>
              <tr>
                <th scope="row" colSpan={columnCount - 1} style={rightCell}>
                  Sisa tagihan
                </th>
                <td style={rightCell}>{amount(remaining ?? null)}</td>
              </tr>
            </>
          )}
        </tfoot>
      </table>
      {paidDocument ? (
        <section style={{ margin: "0.7rem 0", breakInside: "avoid" }}>
          <p style={{ fontWeight: 700, color: "#166534" }}>Status pembayaran: LUNAS</p>
          {paidDate && <p>Tanggal pelunasan: {paidDate}</p>}
          {paymentReference && <p>Referensi pembayaran terakhir: {paymentReference}</p>}
        </section>
      ) : (
        !cancelled && (
          <>
            {dueDate && <p>Jatuh tempo: {dueDate}</p>}
            {bankInfo && (
              <section style={{ breakInside: "avoid" }}>
                <p>Pembayaran dapat dilakukan melalui transfer ke:</p>
                <p style={{ textAlign: "center", whiteSpace: "pre-wrap", margin: "0.6rem 0" }}>
                  {bankInfo}
                </p>
              </section>
            )}
            {instructions ? (
              <p style={{ whiteSpace: "pre-wrap", margin: "0.6rem 0" }}>{instructions}</p>
            ) : (
              (phone || email || website) && (
                <p style={{ margin: "0.6rem 0" }}>
                  {phone || email
                    ? `Bukti pembayaran dan pertanyaan dapat disampaikan kepada Tim Redaksi melalui ${[phone, email].filter(Boolean).join(" atau ")}. `
                    : ""}
                  {website && `Informasi lebih lanjut tersedia di ${website}.`}
                </p>
              )
            )}
          </>
        )
      )}
      <p style={{ marginTop: "0.8rem" }}>
        Demikian pemberitahuan ini kami sampaikan. Terima kasih atas kerja sama Anda.
      </p>
    </div>
  );
}

export function InvoiceIndexFooter({ journal, indexes }: { journal: string; indexes: string[] }) {
  if (!indexes.length) return null;
  return (
    <footer
      style={{
        marginTop: "2.25rem",
        breakInside: "avoid",
        fontFamily: "Arial, sans-serif",
        fontSize: "9pt",
      }}
    >
      <p>{journal} terindeks di:</p>
      <p style={{ display: "flex", flexWrap: "wrap", gap: "0.25rem", marginTop: "0.2rem" }}>
        {indexes.map((index) => (
          <span key={index} style={{ ...cell, display: "inline-block" }}>
            {index}
          </span>
        ))}
      </p>
    </footer>
  );
}
