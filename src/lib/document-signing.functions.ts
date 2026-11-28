import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { reviewCanBeVerified, reviewSignatureRole } from "./document-signature";

const documentId = z.string().regex(/^[A-Za-z0-9_-]{1,72}$/);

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
    const { data: roles, error: roleError } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .in("role", ["admin", "editor"])
      .limit(1);
    if (roleError || !roles?.length)
      throw new Error("Pengesahan review memerlukan akses admin atau editor.");
    const { data: review, error } = await context.supabase
      .from("reviews")
      .update({ status: "Approved" })
      .eq("id", data.id)
      .in("status", ["Draft", "Pending Approval"])
      .not("reviewer_name", "is", null)
      .neq("reviewer_name", "")
      .select("id")
      .maybeSingle();
    if (error || !review)
      throw new Error("Review tidak dapat disahkan. Pastikan reviewer sudah ditugaskan.");
    return { ok: true };
  });
