import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const roleSchema = z.enum(["admin", "editor", "reviewer", "finance", "author"]);

async function requireAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", context.userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error || !data) throw new Error("Hanya administrator yang dapat mengelola peran pengguna.");
}

export const getTeamMembers = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [profiles, roles] = await Promise.all([
      supabaseAdmin.from("profiles").select("user_id,full_name,email,affiliation,avatar_url,created_at").order("full_name"),
      supabaseAdmin.from("user_roles").select("user_id,role"),
    ]);
    if (profiles.error || roles.error) throw new Error("Daftar pengguna tidak dapat dimuat.");
    const roleMap = new Map<string, string[]>();
    for (const row of roles.data ?? []) {
      roleMap.set(row.user_id, [...(roleMap.get(row.user_id) ?? []), row.role]);
    }
    return (profiles.data ?? []).map((profile) => ({
      ...profile,
      roles: roleMap.get(profile.user_id) ?? [],
    }));
  });

export const setTeamMemberRole = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    userId: z.string().uuid(),
    role: roleSchema,
    enabled: z.boolean(),
  }))
  .handler(async ({ context, data }) => {
    await requireAdmin(context);
    if (data.userId === context.userId && data.role === "admin" && !data.enabled) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { count, error } = await supabaseAdmin
        .from("user_roles").select("id", { count: "exact", head: true }).eq("role", "admin");
      if (error || (count ?? 0) <= 1) throw new Error("Administrator terakhir tidak dapat menurunkan perannya sendiri.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.enabled) {
      const { error } = await supabaseAdmin.from("user_roles").upsert(
        { user_id: data.userId, role: data.role },
        { onConflict: "user_id,role", ignoreDuplicates: true },
      );
      if (error) throw new Error("Peran pengguna tidak dapat ditambahkan.");
    } else {
      const { error } = await supabaseAdmin.from("user_roles")
        .delete().eq("user_id", data.userId).eq("role", data.role);
      if (error) throw new Error("Peran pengguna tidak dapat dihapus.");
    }
    return { ok: true };
  });
