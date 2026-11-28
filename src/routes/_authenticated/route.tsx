import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    // On a hard reload, Supabase may still be restoring/refreshing the persisted
    // session. Retry transient auth transport failures before deciding the user
    // is signed out; otherwise the root error boundary can flash on first load.
    let user = null;
    let authError: Error | null = null;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const result = await supabase.auth.getUser();
        user = result.data.user;
        authError = result.error;
      } catch (error) {
        authError = error instanceof Error ? error : new Error("Pemeriksaan sesi gagal.");
      }
      if (user || !authError) break;
      if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
    }
    if (authError) {
      console.error("[Auth] Session check failed after retries:", authError);
      throw authError;
    }
    if (!user) throw redirect({ to: "/" });
  },
  component: () => <Outlet />,
});