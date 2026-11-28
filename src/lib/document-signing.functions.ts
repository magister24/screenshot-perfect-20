import { reviewDocumentDateSchema, withReviewDocumentDate } from "./review-document-date";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { reviewCanBeVerified, reviewSignatureRole } from "./document-signature";
import { reviewRecommendationValues } from "./review-recommendation";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

const documentId = z.string().regex(/^[A-Za-z0-9_-]{1,72}$/);
const editableReviewStatuses = ["Draft", "Pending Approval"];

async function requireReviewEditor(context: {
  supabase: SupabaseClient<Database>;
  userId: string;
}) {
  const { data: roles, error } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", context.userId)
    .in("role", ["admin", "editor"])
    .limit(1);
  if (error || !roles?.length) throw new Error("Tindakan ini memerlukan akses admin atau editor.");
}

export const getDocumentQrToken = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ kind: z.enum(["invoice", "review"]), id: documentId }))
  .handler(async ({ data, context }) => {
    const { makeDocumentToken } = await import("./document-token.server");
    if (data.kind === "invoice") {
      const { data: invoice, error } = await context.supabase
        .from("invoices")
        .select("id")
        .eq("id", data.id)
        .maybeSingle();
      if (error || !invoice) throw new Error("Invoice tidak dapat diverifikasi.");
      return makeDocumentToken("invoice", invoice.id);
    }
    const { data: review, error } = await context.supabase
      .from("reviews")
      .select("id,status,reviewer_type,reviewer_name")
      .eq("id", data.id)
      .maybeSingle();
    if (error || !review?.reviewer_name || !reviewCanBeVerified(review.status))
      throw new Error("Review belum disahkan oleh editor.");
    return makeDocumentToken(reviewSignatureRole(review.reviewer_type), review.id);
  });

export const approveReviewForExport = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await requireReviewEditor(context);
    const { data: review, error } = await context.supabase
      .from("reviews")
      .update({ status: "Approved" })
      .eq("id", data.id)
      .in("status", editableReviewStatuses)
      .not("reviewer_name", "is", null)
      .neq("reviewer_name", "")
      .select("id,status,items,final_recommendation")
      .maybeSingle();
    if (error || !review)
      throw new Error("Review tidak dapat disahkan. Pastikan reviewer sudah ditugaskan.");
    return review;
  });

export const saveReviewDocumentDetails = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z
      .object({
        id: z.string().uuid(),
        recommendation: z.enum(reviewRecommendationValues).optional(),
        reviewDate: reviewDocumentDateSchema.optional(),
      })
      .refine(
        (data) => data.recommendation || data.reviewDate,
        "Pilih rekomendasi atau tanggal review.",
      ),
  )
  .handler(async ({ data, context }) => {
    await requireReviewEditor(context);
    const updates: TablesUpdate<"reviews"> = {};
    if (data.recommendation) updates.final_recommendation = data.recommendation;
    if (data.reviewDate) {
      const { data: current, error } = await context.supabase
        .from("reviews")
        .select("items")
        .eq("id", data.id)
        .in("status", editableReviewStatuses)
        .maybeSingle();
      if (error || !current) throw new Error("Tanggal hanya dapat diubah sebelum review disahkan.");
      updates.items = withReviewDocumentDate(current.items, data.reviewDate);
    }
    const { data: review, error } = await context.supabase
      .from("reviews")
      .update(updates)
      .eq("id", data.id)
      .in("status", editableReviewStatuses)
      .select("id,items,final_recommendation")
      .maybeSingle();
    if (error || !review)
      throw new Error("Perubahan tidak tersimpan. Ubah dokumen sebelum review disahkan.");
    return review;
  });
