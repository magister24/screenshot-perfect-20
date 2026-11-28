import { queryOptions } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { JournalWorkspaceData } from "@/lib/journal-domain";

export const getJournalWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<JournalWorkspaceData> => {
    const [articles, journals, reviewers, templates, reviews, loaDocuments, invoices, payments, signatories, aiProviders, aiUsageLogs, settings, auditLogs, recycleBin, profile] =
      await Promise.all([
        context.supabase.from("articles").select("*").order("created_at", { ascending: false }),
        context.supabase.from("journals").select("*").order("name"),
        context.supabase.from("reviewers").select("*").order("name"),
        context.supabase.from("templates").select("*").order("name"),
        context.supabase.from("reviews").select("*").neq("status","Draft sample").order("created_at", { ascending: false }),
        context.supabase.from("loa_documents").select("*").order("created_at", { ascending: false }),
        context.supabase.from("invoices").select("*").order("created_at", { ascending: false }),
        context.supabase.from("payments").select("*").order("created_at", { ascending: false }),
        context.supabase.from("signatories").select("*").order("name"),
        context.supabase.from("ai_providers").select("*").order("created_at", { ascending: false }),
        context.supabase.from("ai_usage_logs").select("*").order("created_at", { ascending: false }),
        context.supabase.from("system_settings").select("*").order("key"),
        context.supabase.from("audit_logs").select("*").order("timestamp", { ascending: false }),
        context.supabase.from("recycle_bin").select("*").order("deleted_at", { ascending: false }),
        context.supabase.from("profiles").select("email").eq("user_id", context.userId).maybeSingle(),
      ]);

    const firstError = [
      articles.error,
      journals.error,
      reviewers.error,
      templates.error,
      reviews.error,
      loaDocuments.error,
      invoices.error,
      payments.error,
      signatories.error,
      aiProviders.error,
      aiUsageLogs.error,
      settings.error,
      auditLogs.error,
      recycleBin.error,
      profile.error,
    ].find((error) => error !== null);

    if (firstError) {
      console.error("Journal workspace data could not be loaded.", firstError);
      throw new Error("Some journal records could not be loaded. Please try again.");
    }

    return {
      articles: articles.data ?? [],
      journals: journals.data ?? [],
      reviewers: reviewers.data ?? [],
      templates: templates.data ?? [],
      reviews: reviews.data ?? [],
      loaDocuments: loaDocuments.data ?? [],
      invoices: invoices.data ?? [],
      payments: payments.data ?? [],
      signatories: signatories.data ?? [],
      aiProviders: aiProviders.data ?? [],
      aiUsageLogs: aiUsageLogs.data ?? [],
      settings: settings.data ?? [],
      auditLogs: auditLogs.data ?? [],
      recycleBin: recycleBin.data ?? [],
      currentUserEmail: profile.data?.email ?? "",
    };
  });

export const journalWorkspaceQueryOptions = () =>
  queryOptions({
    queryKey: ["journal-workspace"],
    queryFn: () => getJournalWorkspace(),
  });