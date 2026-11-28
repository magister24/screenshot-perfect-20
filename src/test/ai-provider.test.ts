// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  modelList,
  providerBase,
  providerRequest,
  readKey,
  writeKey,
} from "@/lib/ai-provider.server";

const objects = vi.hoisted(() => new Map<string, string>());
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    storage: {
      getBucket: async () => ({ data: { public: false } }),
      from: () => ({
        upload: async (id: string, data: string) => {
          objects.set(id, data);
          return {};
        },
        download: async (id: string) => ({ data: new Blob([objects.get(id) ?? ""]) }),
      }),
    },
  },
}));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  objects.clear();
});
describe("Konfigurasi AI", () => {
  it("mengambil dan mengurutkan model dari penyedia", async () => {
    const request = vi
      .fn()
      .mockResolvedValue(Response.json({ data: [{ id: "z" }, { id: "a" }, { id: "z" }] }));
    vi.stubGlobal("fetch", request);
    expect(await modelList("https://api.openai.com/v1", "test-only")).toEqual(["a", "z"]);
    expect(request).toHaveBeenCalledWith(
      "https://api.openai.com/v1/models",
      expect.objectContaining({
        redirect: "error",
        headers: expect.objectContaining({ Authorization: "Bearer test-only" }),
      }),
    );
  });
  it("menolak URL tak dikenal sebelum mengirim kunci", async () => {
    const request = vi.fn();
    vi.stubGlobal("fetch", request);
    await expect(
      providerRequest("https://example.org/v1", "test-only", "models"),
    ).rejects.toThrow();
    expect(request).not.toHaveBeenCalled();
    expect(providerBase("https://generativelanguage.googleapis.com/v1beta/")).toMatch(/openai$/);
  });
  it("merahasiakan isi pesan kesalahan penyedia", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("secret-test", { status: 401 })));
    await expect(modelList("https://api.openai.com/v1", "test-only")).rejects.toThrow(
      "Penyedia menolak akses.",
    );
  });
  it("mengenkripsi kunci dan mengikatnya ke alamat penyedia", async () => {
    vi.stubEnv("AI_PROVIDER_ENCRYPTION_KEY", btoa("x".repeat(32)));
    await writeKey("id", "https://api.openai.com/v1", "sample-secret");
    expect(objects.get("id")).not.toContain("sample-secret");
    expect(await readKey("id", "https://api.openai.com/v1")).toBe("sample-secret");
    expect(await readKey("id", "https://api.deepseek.com")).toBe("");
  });
});
