import { loaJournal, loaSignatory } from "@/lib/loa-signatory";
// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import { toDataURL } from "qrcode";
import { invoiceSigner, reviewCanBeVerified, wordDocumentWithQr } from "@/lib/document-signature";
import { makeDocumentToken, readDocumentToken } from "@/lib/document-token.server";

afterEach(() => vi.unstubAllEnvs());

it("mengikat QR ke dokumen dan posisi penandatangan yang berbeda", async () => {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "document-token-test");
  const tokens = await Promise.all(
    (["invoice", "reviewer_1", "reviewer_2"] as const).map((kind) =>
      makeDocumentToken(kind, "record-1"),
    ),
  );
  expect(new Set(tokens).size).toBe(3);
  expect(await readDocumentToken(tokens[2]!)).toEqual({ kind: "reviewer_2", id: "record-1" });
  expect(await readDocumentToken(tokens[2]!.replace("reviewer_2", "reviewer_1"))).toBeNull();
  expect(await readDocumentToken(tokens[0]!.replace("record-1", "record-2"))).toBeNull();
  expect(await readDocumentToken("record-1")).toBeNull();
  expect(await readDocumentToken("INV-2026-0001")).toBeNull();
  expect(reviewCanBeVerified("Draft")).toBe(false);
  expect(reviewCanBeVerified("Approved")).toBe(true);
});

it("menanam PNG QR ke dokumen Word dan menyimpan penandatangan pada data invoice", async () => {
  const png = await toDataURL("https://example.test/verify/test");
  const content = wordDocumentWithQr(`<html><body><img src="${png}"></body></html>`, png);
  const image = content.split("Content-Location: signature.png\\r\\n\\r\\n")[1]?.split("\\r\\n--")[0];
  expect(image?.replaceAll("\\r\\n", "")).toBe(png.split(",")[1]);
  expect(invoiceSigner([{ description: "APC", invoice_signer: "Keuangan Jurnal" }])).toBe(
    "Keuangan Jurnal",
  );
  expect(invoiceSigner([{ description: "APC" }])).toBeUndefined();
});

it("memakai Journal Manager dari jurnal artikel untuk LoA baru", () => {
  const journals = [
    { id: "a", manager_name: "Manajer A" },
    { id: "b", manager_name: " Manajer B " },
  ];
  expect(loaSignatory(loaJournal(journals, "b"))).toEqual({
    signatory_name: "Manajer B",
    signatory_role: "Journal Manager",
    reviewer_id: null,
  });
  expect(loaJournal(journals, null)).toBeUndefined();
  expect(loaJournal(journals.slice(0, 1), null)?.id).toBe("a");
  expect(loaJournal(journals.slice(0, 1), "unknown")).toBeUndefined();
  expect(loaSignatory({ manager_name: " " })).toBeUndefined();
});

it("mempertahankan nama penandatangan pada LoA yang telah diterbitkan", () => {
  const prior = {
    signatory_name: "Penandatangan awal",
    signatory_role: "Ketua",
    reviewer_id: "reviewer-lama",
  };
  expect(loaSignatory({ manager_name: "Manajer sekarang" }, prior)).toEqual(prior);
});
