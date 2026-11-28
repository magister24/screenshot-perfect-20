import { createClient } from "@supabase/supabase-js";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { Database } from "@/integrations/supabase/types";

const verificationInput = z.object({ token: z.string().trim().min(1).max(160) });

export const verifyPublicDocument = createServerFn({ method: "GET" })
  .inputValidator(verificationInput)
  .handler(async ({ data }) => {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) {
      console.error("Public document verification is missing backend configuration.");
      return null;
    }

    const publicClient = createClient<Database>(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(
            typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
          );
          if (init?.headers) new Headers(init.headers).forEach((value, name) => headers.set(name, value));
          if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) {
            headers.delete("Authorization");
          }
          headers.set("apikey", key);
          return fetch(input, { ...init, headers });
        },
      },
    });

    const { data: result, error } = await publicClient.rpc("verify_document", {
      _token: data.token,
    });
    if (error) {
      console.error("Public document verification failed.", error);
      return null;
    }
    return result;
  });