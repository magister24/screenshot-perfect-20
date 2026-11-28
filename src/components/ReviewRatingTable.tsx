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

export function ReviewRatingTable({ rows }: { rows: RatingRow[] }) {
  return (
    <div className="overflow-x-auto print:overflow-visible">
      <table
        aria-label="Daftar pertanyaan dan penilaian"
        style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem" }}
      >
        <thead>
          <tr>
            <th scope="col" style={{ ...cell, textAlign: "left" }}>
              Pertanyaan
            </th>
            {reviewRatings.map((rating) => (
              <th key={rating} scope="col" style={cell}>
                {rating}
              </th>
            ))}
            <th scope="col" style={{ ...cell, textAlign: "left" }}>
              Keterangan
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ question, rating, note }, index) => (
            <tr key={index} style={{ breakInside: "avoid" }}>
              <th
                scope="row"
                style={{ ...cell, textAlign: "left", fontWeight: 400, whiteSpace: "pre-wrap" }}
              >
                {index + 1}. {question || "Pertanyaan"}
              </th>
              {reviewRatings.map((option) => (
                <td key={option} style={{ ...cell, textAlign: "center" }}>
                  <span aria-label={rating === option ? "Dipilih" : "Belum dipilih"}>
                    {rating === option ? "☑" : "☐"}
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
