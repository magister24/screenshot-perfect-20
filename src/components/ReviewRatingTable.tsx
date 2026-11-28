import type { CSSProperties } from "react";
import { reviewRatings } from "@/lib/review-rubric";

type RatingRow = {
  question: string;
  rating?: (typeof reviewRatings)[number];
  note?: string;
};

const cell: CSSProperties = {
  border: "1px solid #777",
  padding: "0.35rem",
  verticalAlign: "top",
  overflowWrap: "anywhere",
};

export function ReviewRatingTable({
  rows,
  report = false,
}: {
  rows: RatingRow[];
  report?: boolean;
}) {
  return (
    <div className="overflow-x-auto print:overflow-visible">
      <table
        aria-label="Daftar pertanyaan dan penilaian"
        style={{
          width: "100%",
          borderCollapse: "collapse",
          fontSize: report ? "10pt" : "0.875rem",
          ...(report ? { tableLayout: "fixed" } : {}),
        }}
      >
        {report && (
          <colgroup>
            <col style={{ width: "6%" }} />
            <col style={{ width: "37%" }} />
            <col style={{ width: "10%" }} />
            <col style={{ width: "8%" }} />
            <col style={{ width: "8%" }} />
            <col style={{ width: "31%" }} />
          </colgroup>
        )}
        <thead style={{ display: "table-header-group" }}>
          <tr>
            {report && (
              <th scope="col" style={cell}>
                No.
              </th>
            )}
            <th scope="col" style={{ ...cell, textAlign: "left" }}>
              {report ? "Deskripsi / Description" : "Pertanyaan"}
            </th>
            {reviewRatings.map((rating) => (
              <th key={rating} scope="col" style={cell}>
                {rating}
              </th>
            ))}
            <th scope="col" style={{ ...cell, textAlign: "left" }}>
              {report ? "Keterangan / Other Comments" : "Keterangan"}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ question, rating, note }, index) => (
            <tr key={index} style={{ breakInside: "avoid", pageBreakInside: "avoid" }}>
              {report && <td style={{ ...cell, textAlign: "center" }}>{index + 1}.</td>}
              <th
                scope="row"
                style={{ ...cell, textAlign: "left", fontWeight: 400, whiteSpace: "pre-wrap" }}
              >
                {!report && `${index + 1}. `}
                {question || "Pertanyaan"}
              </th>
              {reviewRatings.map((option) => (
                <td key={option} style={{ ...cell, textAlign: "center" }}>
                  <span aria-label={rating === option ? "Dipilih" : "Belum dipilih"}>
                    {report ? (rating === option ? "✓" : "") : rating === option ? "☑" : "☐"}
                  </span>
                </td>
              ))}
              <td style={{ ...cell, whiteSpace: "pre-wrap" }}>{note || " "}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
