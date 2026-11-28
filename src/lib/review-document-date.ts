import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";

export const reviewDocumentDateSchema = z.iso.date();

function metadata(items: unknown) {
  if (!items || typeof items !== "object" || Array.isArray(items)) return undefined;
  return items as Record<string, unknown>;
}

export function reviewAssessments(items: unknown) {
  return metadata(items)?.["assessments"] ?? items;
}

export function reviewDocumentDate(items: unknown, createdAt: unknown) {
  const date = reviewDocumentDateSchema.safeParse(metadata(items)?.["reviewDate"]);
  return date.success ? date.data : typeof createdAt === "string" ? createdAt.slice(0, 10) : "";
}

export function withReviewDocumentDate(items: Json, reviewDate: string): Json {
  if (items && typeof items === "object" && !Array.isArray(items)) {
    return { ...items, reviewDate };
  }
  return { assessments: Array.isArray(items) ? items : [], reviewDate };
}
