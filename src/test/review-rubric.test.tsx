import { render, within } from "@testing-library/react";
import { expect, it } from "vitest";
import { ReviewRatingTable } from "@/components/ReviewRatingTable";
import { activeReviewRubric, parseScoredReview } from "@/lib/review-rubric";

it("mengutamakan template aktif jurnal artikel dan mengabaikan template nonaktif", () => {
  const base = {
    type: "review",
    active: true,
    fields: { manualDocument: { questions: ["Apa kontribusi naskah?"] } },
    created_at: "2026-01-01",
  };
  const templates = [
    { ...base, id: "global", name: "Global", journal_id: null, created_at: "2026-02-01" },
    { ...base, id: "journal", name: "Jurnal", journal_id: "journal" },
    {
      ...base,
      id: "inactive",
      name: "Nonaktif",
      journal_id: "journal",
      active: false,
      created_at: "2026-03-01",
    },
    {
      ...base,
      id: "upload",
      name: "Unggahan",
      journal_id: "journal",
      fields: {},
      created_at: "2026-03-01",
    },
  ];
  expect(activeReviewRubric(templates, "journal")).toEqual({
    name: "Jurnal",
    questions: ["Apa kontribusi naskah?"],
  });
  expect(activeReviewRubric(templates, "other").name).toBe("Global");
  expect(activeReviewRubric([], null).questions.length).toBeGreaterThan(0);
});

it("mencocokkan jawaban berdasarkan nomor dan mencentang satu nilai per pertanyaan", () => {
  const content = JSON.stringify({
    summary: "Ringkasan",
    items: [
      { number: 2, rating: "Cukup", note: "Rincian metode belum tersedia." },
      { number: 1, rating: "Baik", note: "Tujuan dinyatakan dengan jelas." },
    ],
  });
  const { items } = parseScoredReview(content, ["Bagaimana tujuan?", "Bagaimana metode?"]);
  const { getAllByRole } = render(<ReviewRatingTable rows={items} />);
  const [, first, second] = getAllByRole("row");
  expect(within(first!).getAllByText("☑")).toHaveLength(1);
  expect(within(first!).getByText("Tujuan dinyatakan dengan jelas.")).toBeInTheDocument();
  expect(within(second!).getByText("Rincian metode belum tersedia.")).toBeInTheDocument();
  expect(
    within(second!)
      .getAllByRole("cell")
      .map((cell) => cell.textContent),
  ).toEqual(["☐", "☐", "☑", "Rincian metode belum tersedia."]);
  expect(() => parseScoredReview(content, ["Pertanyaan baru?"])).toThrow("satu nilai");
  expect(() =>
    parseScoredReview(content.replace('"number":2', '"number":1'), ["A?", "B?"]),
  ).toThrow("satu nilai");
});

it("menjaga nomor dan subitem formulir acuan pada ekspor review", () => {
  const questions = activeReviewRubric([], null).questions;
  const { getAllByRole, getByText } = render(
    <ReviewRatingTable rows={questions.map((question) => ({ question }))} report />,
  );
  expect(questions).toHaveLength(14);
  expect(getByText("Uji Turnitin")).toBeInTheDocument();
  expect(getByText("Bagian Pendahuluan / Introduction Section")).toBeInTheDocument();
  expect(getByText("Referensi / Reference")).toBeInTheDocument();
  expect(getByText("4.")).toHaveAttribute("rowspan", "2");
  expect(getByText("10.")).toHaveAttribute("rowspan", "2");
  expect(getAllByRole("row")).toHaveLength(15);
});
