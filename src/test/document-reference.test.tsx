import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import {
  activePdfReference,
  DocumentReferencePreview,
} from "@/components/DocumentReferencePreview";
import type { Template } from "@/lib/journal-domain";

const download = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { storage: { from: () => ({ download }) } },
}));

afterEach(() => vi.restoreAllMocks());

it("menampilkan peramban PDF asli dari penyimpanan privat dan beralih ke dokumen terisi", async () => {
  const original = new Blob(["%PDF-1.7\nexample"], { type: "application/pdf" });
  download.mockResolvedValueOnce({ data: original });
  const create = vi.fn().mockReturnValue("blob:test-original");
  const revoke = vi.fn();
  const urlApi = globalThis.URL;
  const oldCreate = urlApi.createObjectURL;
  const oldRevoke = urlApi.revokeObjectURL;
  urlApi.createObjectURL = create;
  urlApi.revokeObjectURL = revoke;
  try {
    const { unmount } = render(
      <DocumentReferencePreview
        reference={{ path: "private/original.pdf", filename: "original.pdf" }}
      >
        <p>Isi dokumen terbit</p>
      </DocumentReferencePreview>,
    );
    await waitFor(() =>
      expect(screen.getByTitle("original.pdf")).toHaveAttribute(
        "src",
        "blob:test-original#view=FitH",
      ),
    );
    expect(download).toHaveBeenCalledWith("private/original.pdf");
    expect(create.mock.calls[0]?.[0]).toMatchObject({
      type: "application/pdf",
      size: original.size,
    });
    expect(screen.queryByText("Isi dokumen terbit")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dokumen terisi" }));
    expect(screen.getByText("Isi dokumen terbit")).toBeInTheDocument();
    unmount();
    expect(revoke).toHaveBeenCalledWith("blob:test-original");
  } finally {
    urlApi.createObjectURL = oldCreate;
    urlApi.revokeObjectURL = oldRevoke;
  }
});

it("memilih PDF aktif khusus jurnal sebelum acuan global", () => {
  const base: Template = {
    id: "base",
    type: "loa",
    name: "LoA",
    active: true,
    file_url: "global.pdf",
    filename: "global.pdf",
    journal_id: null,
    created_at: "2026-11-01",
    version: "1",
    fields: {},
  };
  const templates = [
    base,
    { ...base, id: "review", type: "review" },
    { ...base, id: "inactive", active: false, journal_id: "a" },
    {
      ...base,
      id: "journal-a",
      journal_id: "a",
      file_url: "a.pdf",
      filename: "a.pdf",
      created_at: "2026-10-01",
    },
  ];
  expect(activePdfReference(templates, "loa", "a")?.path).toBe("a.pdf");
  expect(activePdfReference(templates, "loa", "b")?.path).toBe("global.pdf");
});

it("dapat membuka penilaian terisi terlebih dahulu sambil tetap menyediakan PDF acuan", () => {
  render(
    <DocumentReferencePreview
      reference={{ path: "private/review.pdf", filename: "review.pdf" }}
      defaultView="document"
    >
      <p>Penilaian lengkap</p>
    </DocumentReferencePreview>,
  );
  expect(screen.getByText("Penilaian lengkap")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Dokumen terisi" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(screen.getByRole("button", { name: "PDF acuan asli" })).toBeInTheDocument();
  expect(screen.queryByTitle("review.pdf")).not.toBeInTheDocument();
});
