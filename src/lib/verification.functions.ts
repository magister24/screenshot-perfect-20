import { reviewDocumentDate } from "./review-document-date";
import { invoiceDocumentSetting } from "./invoice-document";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getFirstAuthor } from "@/lib/journal-domain";
import {
  invoiceSigner,
  reviewCanBeVerified,
  reviewSignatureLabels,
  reviewSignatureRole,
} from "./document-signature";

const verificationInput = z.object({
  token: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .regex(/^[A-Za-z0-9._/-]+$/),
});

export const verifyPublicDocument = createServerFn({ method: "GET" })
  .inputValidator(verificationInput)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const digestPayload = async (payload: Record<string, string | number | null>) => {
      const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(JSON.stringify(payload)),
      );
      const hash = Array.from(new Uint8Array(digest), (byte) =>
        byte.toString(16).padStart(2, "0"),
      ).join("");
      return { ...payload, hash };
    };

    const invoiceSummary = async (invoiceId: string) => {
      const { data: invoice, error } = await supabaseAdmin
        .from("invoices")
        .select("invoice_number,journal_name,title,bill_to,issue_date,total_amount,status,items")
        .eq("id", invoiceId)
        .maybeSingle();
      if (error) throw error;
      if (!invoice) return null;
      return digestPayload({
        documentType: "Invoice Article Processing Charge (APC)",
        documentNumber: invoice.invoice_number,
        journalName: invoice.journal_name ?? "Journal",
        articleTitle: invoice.title,
        authors: invoice.bill_to,
        issueDate: invoice.issue_date,
        totalAmount: invoice.total_amount,
        status:
          invoice.status === "Cancelled"
            ? "REVOKED"
            : invoice.status === "Paid"
              ? "PAID & VERIFIED"
              : invoice.status === "Partially Paid"
                ? "PARTIALLY PAID"
                : "UNPAID",
        signatoryName: invoiceSigner(invoice.items) ?? "Tim keuangan",
        signatoryRole:
          invoiceDocumentSetting(invoice.items, "invoice_signer_role") || "Penandatangan Invoice",
      });
    };

    try {
      if (/^(?:invoice|reviewer_[12])\./.test(data.token)) {
        const { readDocumentToken } = await import("./document-token.server");
        const token = await readDocumentToken(data.token);
        if (!token) return null;
        if (token.kind === "invoice") return await invoiceSummary(token.id);
        const { data: review, error } = await supabaseAdmin
          .from("reviews")
          .select("id,article_id,reviewer_name,reviewer_type,created_at,status,items")
          .eq("id", token.id)
          .maybeSingle();
        if (error) throw error;
        if (
          !review?.reviewer_name ||
          reviewSignatureRole(review.reviewer_type) !== token.kind ||
          (!reviewCanBeVerified(review.status) && review.status !== "Revoked")
        )
          return null;
        const { data: article, error: articleError } = await supabaseAdmin
          .from("articles")
          .select("title,authors")
          .eq("id", review.article_id ?? "")
          .maybeSingle();
        if (articleError) throw articleError;
        return await digestPayload({
          documentType: "Laporan Review Sejawat",
          documentNumber: review.id,
          journalName: "Journal",
          articleTitle: article?.title ?? "Article",
          authors: article ? getFirstAuthor(article.authors).name : null,
          issueDate: reviewDocumentDate(review.items, review.created_at),
          signatoryName: review.reviewer_name,
          signatoryRole: reviewSignatureLabels[token.kind],
          status: review.status === "Revoked" ? "REVOKED" : "VERIFIED REVIEW REPORT",
        });
      }

      const { data: loa, error: loaError } = await supabaseAdmin
        .from("loa_documents")
        .select(
          "id, loa_number, journal_name, title, authors_text, volume, issue, year, date, signatory_name, signatory_role, status",
        )
        .eq("verification_token", data.token)
        .maybeSingle();
      if (loaError) throw loaError;
      if (loa) {
        return await digestPayload({
          documentType: "Letter of Acceptance (LoA)",
          documentNumber: loa.loa_number,
          journalName: loa.journal_name ?? "Journal",
          articleTitle: loa.title,
          authors: loa.authors_text,
          volume: loa.volume,
          issue: loa.issue,
          year: loa.year,
          issueDate: loa.date,
          signatoryName: loa.signatory_name,
          signatoryRole: loa.signatory_role,
          status: loa.status === "Revoked" ? "REVOKED" : "VALID & OFFICIAL",
        });
      }

      const { data: loaByNumber, error: loaNumberError } = await supabaseAdmin
        .from("loa_documents")
        .select(
          "id, loa_number, journal_name, title, authors_text, volume, issue, year, date, signatory_name, signatory_role, status",
        )
        .or(`id.eq.${data.token},loa_number.eq.${data.token}`)
        .maybeSingle();
      if (loaNumberError) throw loaNumberError;
      if (loaByNumber) {
        return await digestPayload({
          documentType: "Letter of Acceptance (LoA)",
          documentNumber: loaByNumber.loa_number,
          journalName: loaByNumber.journal_name ?? "Journal",
          articleTitle: loaByNumber.title,
          authors: loaByNumber.authors_text,
          volume: loaByNumber.volume,
          issue: loaByNumber.issue,
          year: loaByNumber.year,
          issueDate: loaByNumber.date,
          signatoryName: loaByNumber.signatory_name,
          signatoryRole: loaByNumber.signatory_role,
          status: loaByNumber.status === "Revoked" ? "REVOKED" : "VALID & OFFICIAL",
        });
      }

      const { data: invoice, error: invoiceError } = await supabaseAdmin
        .from("invoices")
        .select("id")
        .or(`id.eq.${data.token},invoice_number.eq.${data.token}`)
        .maybeSingle();
      if (invoiceError) throw invoiceError;
      if (invoice) return await invoiceSummary(invoice.id);

      const { data: reviewById, error: reviewIdError } = await supabaseAdmin
        .from("reviews")
        .select("id, article_id, reviewer_name, created_at, items")
        .not("status", "in", '("Draft","Draft sample","Pending Approval")')
        .eq("id", data.token)
        .maybeSingle();
      if (reviewIdError) throw reviewIdError;
      const review =
        reviewById ??
        (
          await supabaseAdmin
            .from("reviews")
            .select("id, article_id, reviewer_name, created_at, items")
            .not("status", "in", '("Draft","Draft sample","Pending Approval")')
            .eq("article_id", data.token)
            .limit(1)
            .maybeSingle()
        ).data;
      if (!review) return null;

      const { data: article, error: articleError } = await supabaseAdmin
        .from("articles")
        .select("title, authors")
        .eq("id", review.article_id ?? "")
        .maybeSingle();
      if (articleError) throw articleError;
      return await digestPayload({
        documentType: "Official Peer Review Report",
        documentNumber: review.id,
        journalName: "Journal",
        articleTitle: article?.title ?? "Article",
        authors: article ? getFirstAuthor(article.authors).name : "Author",
        issueDate: reviewDocumentDate(review.items, review.created_at),
        signatoryName: review.reviewer_name,
        signatoryRole: "Peer reviewer",
        status: "VERIFIED REVIEW REPORT",
      });
    } catch (error) {
      console.error("Public document verification failed.", error);
      return null;
    }
  });
