import {
  reviewDocumentDate,
  reviewDocumentDateSchema,
  withReviewDocumentDate,
} from "@/lib/review-document-date";
import { readReviewItems } from "@/lib/review-rubric";
import { render, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { DocumentQrExport } from "@/components/DocumentQrExport";
import { PeerReviewExportForm } from "@/components/PeerReviewExportForm";

const { getToken } = vi.hoisted(() => ({ getToken: vi.fn() }));
vi.mock("@/lib/document-signing.functions", () => ({ getDocumentQrToken: getToken }));
vi.mock("qrcode", () => ({ toDataURL: async () => "data:image/png;base64,dGVzdA==" }));

afterEach(() => vi.unstubAllGlobals());

const report = {
  title: "Artikel uji",
  date: "28 November 2026",
  eIssn: "",
  items: [],
  comments: "",
};

it("mencetak hanya tingkat revisi yang dipilih dan tetap memahami rekomendasi lama", () => {
  const { getByLabelText, queryByText, rerender } = render(
    <PeerReviewExportForm {...report} recommendation="major" />,
  );
  expect(getByLabelText("Dipilih").parentElement).toHaveTextContent(
    "Revisi Mayor / Major Revision",
  );
  expect(queryByText("Revisi Minor")).not.toBeInTheDocument();
  rerender(<PeerReviewExportForm {...report} recommendation="Minor Revision" />);
  expect(getByLabelText("Dipilih").parentElement).toHaveTextContent(
    "Revisi Minor / Minor Revision",
  );
  expect(queryByText("Revisi Mayor")).not.toBeInTheDocument();
  rerender(<PeerReviewExportForm {...report} recommendation="revise" />);
  expect(getByLabelText("Dipilih").parentElement).toHaveTextContent(
    "Naskah dapat dimuat dengan perbaikan berikut",
  );
  expect(queryByText("Revisi Minor")).not.toBeInTheDocument();
});

it("memuat QR di dalam dokumen cetak setelah status review disahkan", async () => {
  vi.stubGlobal(
    "Image",
    class {
      async decode() {}
    },
  );
  getToken.mockResolvedValue("reviewer_2.test-token");
  const props = {
    kind: "review",
    id: "review-id",
    filename: "review",
    signer: "Reviewer Uji",
    signingRole: "Reviewer 2",
  } as const;
  const document = <PeerReviewExportForm {...report} recommendation="minor" />;
  const { getByRole, queryByRole, rerender, findByRole } = render(
    <DocumentQrExport {...props} draft>
      {document}
    </DocumentQrExport>,
  );
  expect(queryByRole("img")).not.toBeInTheDocument();
  rerender(
    <DocumentQrExport {...props} draft={false}>
      {document}
    </DocumentQrExport>,
  );
  const qr = await findByRole("img", { name: "Kode QR verifikasi Reviewer 2" });
  const printable = getByRole("article");
  expect(within(printable).getByRole("img")).toBe(qr);
  expect(qr.closest("a")).toHaveAttribute(
    "href",
    expect.stringContaining("/verify/reviewer_2.test-token"),
  );
  expect(within(printable).getByText(/Revisi Minor/)).toBeInTheDocument();
  rerender(
    <DocumentQrExport {...props} draft>
      {document}
    </DocumentQrExport>,
  );
  expect(queryByRole("img")).not.toBeInTheDocument();
});

it("mengubah tanggal dokumen lama tanpa menghapus centang dan keterangan", () => {
  const questions = [
    { question: "Tujuan penelitian?", rating: "Baik", note: "Tujuan dijelaskan." },
  ];
  expect(reviewDocumentDate(questions, "2026-11-29T03:00:00Z")).toBe("2026-11-29");
  const first = withReviewDocumentDate(questions, "2026-11-25");
  const updated = withReviewDocumentDate(first, "2026-11-26");
  expect(readReviewItems(updated)).toEqual(questions);
  expect(reviewDocumentDate(updated, "2026-11-29T03:00:00Z")).toBe("2026-11-26");
  expect(reviewDocumentDateSchema.safeParse("2026-02-30").success).toBe(false);
});
