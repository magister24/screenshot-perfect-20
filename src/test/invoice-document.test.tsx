import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { InvoiceExportLetter } from "@/components/InvoiceExportLetter";
import {
  invoiceCanExportPaid,
  invoiceDocumentItems,
  invoiceItemsWithSignatory,
} from "@/lib/invoice-document";

const invoice = {
  journal: "Jurnal Uji",
  number: "INV-01",
  date: "28 November 2026",
  recipient: "Penulis Uji",
  title: "Artikel Uji",
  items: [{ description: "Biaya Penerbitan", quantity: 1, unitPrice: 500000 }],
  total: 500000,
  bankInfo: "Bank Contoh",
  dueDate: "12 Desember 2026",
};

it("membedakan surat tagihan dan bukti pelunasan pada tata letak yang sama", () => {
  const { getByText, getByRole, queryByText, rerender } = render(
    <InvoiceExportLetter {...invoice} />,
  );
  expect(getByRole("heading", { name: "INVOICE TAGIHAN" })).toBeInTheDocument();
  expect(getByText("Bank Contoh")).toBeInTheDocument();
  expect(getByText("Jatuh tempo: 12 Desember 2026")).toBeInTheDocument();
  rerender(
    <InvoiceExportLetter
      {...invoice}
      variant="paid"
      paid={500000}
      remaining={0}
      paidDate="2 Desember 2026"
      paymentReference="TRF-001"
    />,
  );
  expect(getByRole("heading", { name: "INVOICE LUNAS" })).toBeInTheDocument();
  expect(getByText("Status pembayaran: LUNAS")).toBeInTheDocument();
  expect(getByText("Referensi pembayaran terakhir: TRF-001")).toBeInTheDocument();
  expect(queryByText("Bank Contoh")).not.toBeInTheDocument();
  expect(queryByText(/Jatuh tempo/)).not.toBeInTheDocument();
});

it("membatasi bukti lunas dan mempertahankan baris invoice lama ketika hanya mengubah penandatangan", () => {
  expect(invoiceCanExportPaid("Paid", 0)).toBe(true);
  expect(invoiceCanExportPaid("Partially Paid", 0)).toBe(false);
  expect(invoiceCanExportPaid("Paid", 100)).toBe(false);
  expect(invoiceCanExportPaid("Cancelled", 0)).toBe(false);
  const existing = [
    { description: "APC", amount: 200000, qty: 2 },
    { description: "DOI", amount: 100000 },
  ];
  const items = invoiceItemsWithSignatory(existing, 500000, 500000, {
    invoice_signer: "Editor Uji",
  });
  expect(invoiceDocumentItems(items, 500000)).toEqual([
    { description: "APC", unitPrice: 200000, quantity: 2 },
    { description: "DOI", unitPrice: 100000, quantity: 1 },
  ]);
});
