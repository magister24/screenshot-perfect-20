import { z } from "zod";
import { reviewAssessments } from "./review-document-date";
import { referenceReviewQuestions } from "./reference-review-form";
import type { Tables } from "@/integrations/supabase/types";

export const reviewRatings = ["Sangat Baik", "Baik", "Cukup"] as const;
export const defaultReviewQuestions = referenceReviewQuestions;

type RubricTemplate = Pick<
  Tables<"templates">,
  "type" | "name" | "active" | "fields" | "journal_id" | "created_at" | "id"
>;

export function activeReviewRubric(templates: RubricTemplate[], journalId: string | null) {
  const candidates = templates.flatMap((template) => {
    if (
      template.type !== "review" ||
      !template.active ||
      (template.journal_id && template.journal_id !== journalId)
    )
      return [];
    const result = z
      .object({
        manualDocument: z.object({ questions: z.array(z.string().trim().min(1)).min(1) }),
      })
      .safeParse(template.fields);
    return result.success ? [{ template, questions: result.data.manualDocument.questions }] : [];
  });
  candidates.sort(
    (left, right) =>
      Number(Boolean(right.template.journal_id)) - Number(Boolean(left.template.journal_id)) ||
      right.template.created_at.localeCompare(left.template.created_at) ||
      right.template.id.localeCompare(left.template.id),
  );
  const selected = candidates[0];
  return selected
    ? { name: selected.template.name, questions: selected.questions }
    : { name: "Review naskah (bawaan)", questions: defaultReviewQuestions };
}

const assessment = z.object({
  rating: z.enum(reviewRatings),
  note: z.string().trim().min(1),
});
const reviewItems = z.array(assessment.extend({ question: z.string().trim().min(1) }));
const aiResponse = z.object({
  summary: z.string().trim().min(1),
  items: z.array(assessment.extend({ number: z.number().int().positive() })),
});

export function readReviewItems(input: unknown) {
  return reviewItems.safeParse(reviewAssessments(input)).data ?? [];
}

export function parseScoredReview(content: string, questions: readonly string[]) {
  const message =
    "Model belum memberikan satu nilai dan keterangan untuk setiap pertanyaan. Coba lagi atau gunakan model chat lain.";
  let data: unknown;
  try {
    data = JSON.parse(content.trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/gi, ""));
  } catch {
    throw new Error(message);
  }
  const result = aiResponse.safeParse(data);
  if (!result.success || result.data.items.length !== questions.length) throw new Error(message);
  const scores = new Map(result.data.items.map((item) => [item.number, item]));
  const items = questions.map((question, index) => {
    const score = scores.get(index + 1);
    if (!score) throw new Error(message);
    return { question, rating: score.rating, note: score.note };
  });
  return { feedback: result.data.summary, items };
}
