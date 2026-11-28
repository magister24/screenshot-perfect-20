import { referenceReviewQuestions, referenceReviewRows } from "@/lib/reference-review-form";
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
  const tableCell = report ? { ...cell, border: "1px solid #000" } : cell;
  const referenceLayout =
    report &&
    rows.length === referenceReviewQuestions.length &&
    rows.every((row, index) => row.question === referenceReviewQuestions[index]);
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
              <th scope="col" style={tableCell}>
                No.
              </th>
            )}
            <th
              scope="col"
              style={{
                ...tableCell,
                textAlign: report ? "center" : "left",
                fontStyle: report ? "italic" : "normal",
              }}
            >
              {report ? "Deskripsi / Description" : "Pertanyaan"}
            </th>
            {reviewRatings.map((rating) => (
              <th key={rating} scope="col" style={tableCell}>
                {rating}
                {report && rating === "Sangat Baik" && (
                  <>
                    <br />/ <em>Very Good</em>
                  </>
                )}
              </th>
            ))}
            <th
              scope="col"
              style={{
                ...tableCell,
                textAlign: report ? "center" : "left",
                fontStyle: report ? "italic" : "normal",
              }}
            >
              {report ? "Keterangan / Other Comments" : "Keterangan"}
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ question, rating, note }, index) => {
            const reference = referenceLayout ? referenceReviewRows[index] : undefined;
            const number = reference?.number ?? `${index + 1}.`;
            const startsGroup = !reference || referenceReviewRows[index - 1]?.number !== number;
            const spansNext = reference && referenceReviewRows[index + 1]?.number === number;
            return (
              <tr key={index} style={{ breakInside: "avoid", pageBreakInside: "avoid" }}>
                {report && startsGroup && (
                  <td
                    rowSpan={spansNext ? 2 : 1}
                    style={{ ...tableCell, textAlign: "center", verticalAlign: "middle" }}
                  >
                    {number}
                  </td>
                )}
                <th
                  scope="row"
                  style={{
                    ...tableCell,
                    textAlign:
                      reference?.number === "0" || reference?.number === "1" ? "center" : "left",
                    fontWeight: reference?.number === "0" ? 700 : 400,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {reference ? (
                    <>
                      {reference.section && <div>{reference.section}</div>}
                      <span
                        style={reference.sub ? { display: "block", paddingLeft: "0.8rem" } : {}}
                      >
                        {reference.sub ? reference.sub + " " : ""}
                        {reference.id}
                        {reference.en && (
                          <>
                            {" "}
                            / <em>{reference.en}</em>
                          </>
                        )}
                      </span>
                    </>
                  ) : (
                    <>
                      {!report && `${index + 1}. `}
                      {question || "Pertanyaan"}
                    </>
                  )}
                </th>
                {reviewRatings.map((option) => (
                  <td key={option} style={{ ...tableCell, textAlign: "center" }}>
                    <span aria-label={rating === option ? "Dipilih" : "Belum dipilih"}>
                      {report ? (rating === option ? "√" : "") : rating === option ? "☑" : "☐"}
                    </span>
                  </td>
                ))}
                <td style={{ ...tableCell, whiteSpace: "pre-wrap" }}>{note || " "}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
