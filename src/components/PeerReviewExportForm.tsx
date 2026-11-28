import type { CSSProperties, ReactNode } from "react";
import { readReviewItems } from "@/lib/review-rubric";
import { ReviewRatingTable } from "./ReviewRatingTable";

const band: CSSProperties = {
  backgroundColor: "#bc0000",
  color: "#fff",
  fontSize: "10pt",
  fontWeight: 700,
  textAlign: "center",
  padding: "2px 6px",
  margin: "1rem 0 0.5rem",
  printColorAdjust: "exact",
  WebkitPrintColorAdjust: "exact",
  breakAfter: "avoid",
};
const labelCell: CSSProperties = { width: "7rem", padding: "0.15rem 0.4rem 0.15rem 0" };

const recommendations = [
  ["accept", "Naskah dapat dimuat tanpa perubahan", "Accept without revisions"],
  ["reject", "Naskah tidak dapat dimuat", "Reject"],
  ["revise", "Naskah dapat dimuat dengan perbaikan", "Accept with revisions"],
] as const;

function Bilingual({ en, children }: { en: string; children: ReactNode }) {
  return (
    <>
      {children} / <em>{en}</em>
    </>
  );
}

export function PeerReviewExportForm({
  title,
  date,
  eIssn,
  items,
  comments,
  recommendation,
}: {
  title: string;
  date: string;
  eIssn: string;
  items: unknown;
  comments: string;
  recommendation: string;
}) {
  const rows = readReviewItems(items);
  const chosen = recommendation.trim().toLowerCase();
  return (
    <div
      style={{ fontFamily: '"Times New Roman", Times, serif', fontSize: "11pt", lineHeight: 1.35 }}
    >
      {eIssn && (
        <p style={{ textAlign: "right", fontSize: "9pt", fontWeight: 700 }}>E-ISSN: {eIssn}</p>
      )}
      <h3 style={{ fontSize: "12pt", fontWeight: 700, textAlign: "center", marginTop: "0.7rem" }}>
        FORMULIR REVIEW ARTIKEL / ARTICLE REVIEW FORM
      </h3>
      <h4 style={band}>ARTIKEL / ARTICLE</h4>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <tbody>
          <tr>
            <th scope="row" style={{ ...labelCell, textAlign: "left", fontWeight: 400 }}>
              Judul artikel
            </th>
            <td colSpan={3}>: {title}</td>
          </tr>
          <tr>
            <th scope="row" style={{ ...labelCell, textAlign: "left", fontWeight: 400 }}>
              Tanggal
            </th>
            <td>: {date}</td>
            <th scope="row" style={{ ...labelCell, textAlign: "left", fontWeight: 400 }}>
              Waktu revisi
            </th>
            <td>: —</td>
          </tr>
        </tbody>
      </table>
      <h4 style={band}>PENILAIAN / SCORE SHEET</h4>
      {rows.length > 0 ? (
        <ReviewRatingTable rows={rows} report />
      ) : (
        <p>Penilaian per pertanyaan belum tersedia untuk review ini.</p>
      )}
      <h4 style={band}>REKOMENDASI / RECOMMENDATION</h4>
      <ol style={{ listStyle: "decimal", paddingLeft: "1.25rem" }}>
        {recommendations.map(([value, label, en]) => (
          <li key={value} style={{ margin: "0.15rem 0" }}>
            <span
              aria-label={
                chosen === value || chosen === label.toLowerCase() ? "Dipilih" : "Belum dipilih"
              }
            >
              {chosen === value || chosen === label.toLowerCase() ? "(✓)" : "(  )"}
            </span>{" "}
            <Bilingual en={en}>{label}</Bilingual>
          </li>
        ))}
      </ol>
      <h5 style={{ fontWeight: 700, marginTop: "0.8rem" }}>Catatan / Notes</h5>
      <p style={{ whiteSpace: "pre-wrap" }}>{comments || "—"}</p>
    </div>
  );
}
