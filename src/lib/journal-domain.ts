import type { Json, Tables } from "@/integrations/supabase/types";

export type Article = Tables<"articles">;
export type Journal = Tables<"journals">;
export type Reviewer = Tables<"reviewers">;
export type Template = Tables<"templates">;
export type Review = Tables<"reviews">;
export type LoaDocument = Tables<"loa_documents">;
export type Invoice = Tables<"invoices">;
export type Payment = Tables<"payments">;
export type Signatory = Tables<"signatories">;
export type AiProvider = Tables<"ai_providers">;
export type AiUsageLog = Tables<"ai_usage_logs">;
export type AuditLog = Tables<"audit_logs">;
export type RecycleItem = Tables<"recycle_bin">;

export function signatoryFromReviewer(
  reviewer: Pick<Reviewer, "id" | "name" | "title" | "affiliation">,
): Pick<Signatory, "reviewer_id" | "name" | "role" | "affiliation" | "qr_mode" | "active"> {
  return {
    reviewer_id: reviewer.id,
    name: reviewer.name,
    role: reviewer.title,
    affiliation: reviewer.affiliation,
    qr_mode: "dynamic",
    active: true,
  };
}

export type JournalWorkspaceData = {
  articles: Article[];
  journals: Journal[];
  reviewers: Reviewer[];
  templates: Template[];
  reviews: Review[];
  loaDocuments: LoaDocument[];
  invoices: Invoice[];
  payments: Payment[];
  signatories: Signatory[];
  aiProviders: AiProvider[];
  aiUsageLogs: AiUsageLog[];
  settings: Tables<"system_settings">[];
  auditLogs: AuditLog[];
  recycleBin: RecycleItem[];
  currentUserEmail: string;
};

export const DEFAULT_SETTINGS = {
  appName: "Legal Advice JM",
  appSubtitle: "Private AI-Powered Journal Management & Document Automation System",
  timezone: "Asia/Makassar",
  currency: "IDR",
  numberingFormatLoa: "{SEQ}/LOA/{JOURNAL_CODE}/{ROMAN_MONTH}/{YEAR}",
  numberingFormatInv: "INV/{YEAR}/{ROMAN_MONTH}/{SEQ}",
  numberingFormatArt: "ART-{YEAR}-{SEQ}",
};

export type InvoicePaymentState = {
  paidAmount: number;
  remainingAmount: number;
  status: "Unpaid" | "Partially Paid" | "Paid";
};

export function calculateInvoicePayment(
  totalAmount: number,
  paidAmount: number,
  amount: number,
): InvoicePaymentState {
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Payment amount must be greater than zero.");
  }

  const nextPaidAmount = Math.round((paidAmount + amount) * 100) / 100;
  const remainingAmount = Math.max(
    0,
    Math.round((totalAmount - nextPaidAmount) * 100) / 100,
  );

  return {
    paidAmount: nextPaidAmount,
    remainingAmount,
    status:
      remainingAmount === 0
        ? "Paid"
        : nextPaidAmount > 0
          ? "Partially Paid"
          : "Unpaid",
  };
}

export function getFirstAuthor(authors: Json): { name: string; email: string; affiliation: string } {
  if (!Array.isArray(authors)) return { name: "", email: "", affiliation: "" };
  const first = authors[0];
  if (!first || typeof first !== "object" || Array.isArray(first)) {
    return { name: "", email: "", affiliation: "" };
  }

  const name = first["name"];
  const email = first["email"];
  const affiliation = first["affiliation"];
  return {
    name: typeof name === "string" ? name : "",
    email: typeof email === "string" ? email : "",
    affiliation: typeof affiliation === "string" ? affiliation : "",
  };
}

export function readArticleAuthors(authors: unknown) {
  if (!Array.isArray(authors)) return [];
  return authors.flatMap((author) => {
    if (!author || typeof author !== "object" || Array.isArray(author)) return [];
    const source = author as Record<string, Json | undefined>;
    return [{
      name: typeof source["name"] === "string" ? source["name"] : "",
      email: typeof source["email"] === "string" ? source["email"] : "",
      affiliation: typeof source["affiliation"] === "string" ? source["affiliation"] : "",
      corresponding: source["corresponding"] === true,
      source,
    }];
  });
}

export function getCorrespondingAuthor(authors: Json) {
  return readArticleAuthors(authors).find((author) => author.corresponding) ?? getFirstAuthor(authors);
}

export function formatIdr(value: number | null | undefined): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value ?? 0);
}