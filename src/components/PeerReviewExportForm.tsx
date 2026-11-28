import type { CSSProperties, ReactNode } from "react";
import { readReviewItems } from "@/lib/review-rubric";
import {
  normalizeReviewRecommendation,
  reviewRecommendationLabels,
} from "@/lib/review-recommendation";
import { ReviewRatingTable } from "./ReviewRatingTable";

const band: CSSProperties = {
  backgroundColor: "#c00000",
  color: "#fff",
  fontSize: "11px",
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
  ["accept", "Naskah dapat dimuat tanpa perubahan", "Manuscripts can be loaded without changes"],
  ["reject", "Naskah tidak dapat dimuat, karena", "The script could not be loaded, because"],
  [
    "revise",
    "Naskah dapat dimuat dengan perbaikan berikut",
    "Manuscripts can be loaded with the following fixes:",
  ],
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
  questions,
  heading = "FORMULIR REVIEW ARTIKEL/ARTICLE REVIEW FORM",
  revisionTime = "—",
}: {
  title: string;
  date: string;
  eIssn: string;
  items: unknown;
  comments: string;
  recommendation: string;
  questions?: string[];
  heading?: string;
  revisionTime?: string;
}) {
  const rows = questions ? questions.map((question) => ({ question })) : readReviewItems(items);
  const chosen = normalizeReviewRecommendation(recommendation);
  const revision = chosen === "minor" || chosen === "major" ? chosen : undefined;
  const checked = revision ? "revise" : chosen;
  return (
    <div
      className="journal-export-document"
      style={{ fontFamily: '"Times New Roman", Times, serif', fontSize: "11px", lineHeight: 1.4 }}
    >
      <style>{`.journal-export-document, .journal-export-document * { font-family: "Times New Roman", Times, serif !important; font-size: 11px !important; line-height: 1.4 !important; } .journal-export-document h1, .journal-export-document h2, .journal-export-document h3, .journal-export-document h4, .journal-export-document h5, .journal-export-document h6 { font-size: 12px !important; line-height: 1.25 !important; }`}</style>
      {eIssn && (
        <p style={{ textAlign: "right", fontSize: "11px", fontWeight: 700 }}>E-ISSN: {eIssn}</p>
      )}
      <h3 style={{ fontSize: "12px", fontWeight: 700, textAlign: "center", marginTop: "0.7rem" }}>
        {heading}
      </h3>
      <h4 style={band}>ARTIKEL / ARTICLE</h4>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <tbody>
          <tr>
            <th scope="row" style={{ ...labelCell, textAlign: "left", fontWeight: 400 }}>
              Judul Artikel
            </th>
            <td colSpan={3}>: {title}</td>
          </tr>
          <tr>
            <th scope="row" style={{ ...labelCell, textAlign: "left", fontWeight: 400 }}>
              Tanggal
            </th>
            <td>: {date}</td>
            <th scope="row" style={{ ...labelCell, textAlign: "left", fontWeight: 400 }}>
              Waktu Revisi
            </th>
            <td>: {revisionTime}</td>
          </tr>
        </tbody>
      </table>
      <h4 style={band}>PENILAIAN / SCORE SHEET*</h4>
      {rows.length > 0 ? (
        <ReviewRatingTable rows={rows} report />
      ) : (
        <p>Penilaian per pertanyaan belum tersedia untuk review ini.</p>
      )}
      <h4 style={band}>REKOMENDASI / RECOMMENDATION*</h4>
      <p>
        Mohon diberi tanda cek (√ ) di depan pilihan yang dipilih. /{" "}
        <em>Please give a check mark (√ ) in the selected option.</em>
      </p>
      <ol style={{ listStyle: "none", paddingLeft: 0 }}>
        {recommendations.map(([value, label, en], index) => (
          <li key={value} style={{ margin: "0.15rem 0" }}>
            <span aria-label={checked === value ? "Dipilih" : "Belum dipilih"}>
              {checked === value ? "( √ )" : "(.........)"}
            </span>{" "}
            {index + 1}. <Bilingual en={en}>{label}</Bilingual>
            {value === "revise" && revision && (
              <div style={{ paddingLeft: "1.25rem", fontWeight: 700 }}>
                <Bilingual en={revision === "major" ? "Major Revision" : "Minor Revision"}>
                  {reviewRecommendationLabels[revision]}
                </Bilingual>
              </div>
            )}
          </li>
        ))}
      </ol>
      <h5 style={{ fontWeight: 700, marginTop: "0.8rem" }}>Catatan :</h5>
      <p style={{ whiteSpace: "pre-wrap" }}>{comments || "—"}</p>
    </div>
  );
}
