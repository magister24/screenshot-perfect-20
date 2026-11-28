import { describe, expect, it } from "vitest";

import { calculateInvoicePayment, signatoryFromReviewer } from "@/lib/journal-domain";

describe("calculateInvoicePayment", () => {
  it("keeps an invoice partially paid while a balance remains", () => {
    expect(calculateInvoicePayment(1_500_000, 0, 500_000)).toEqual({
      paidAmount: 500_000,
      remainingAmount: 1_000_000,
      status: "Partially Paid",
    });
  });

  it("marks an invoice paid when payments cover the total", () => {
    expect(calculateInvoicePayment(1_500_000, 500_000, 1_000_000)).toEqual({
      paidAmount: 1_500_000,
      remainingAmount: 0,
      status: "Paid",
    });
  });

  it("rejects zero or negative payment amounts", () => {
    expect(() => calculateInvoicePayment(1_500_000, 0, 0)).toThrow("Payment amount must be greater than zero.");
    expect(() => calculateInvoicePayment(1_500_000, 0, -1)).toThrow("Payment amount must be greater than zero.");
  });

  it("uses the selected reviewer as the QR signatory", () => {
    expect(signatoryFromReviewer({
      id: "reviewer-1",
      name: "Dr. Rina Putri",
      title: "Editor",
      affiliation: "Legal Advice JM",
    })).toEqual({
      reviewer_id: "reviewer-1",
      name: "Dr. Rina Putri",
      role: "Reviewer",
      affiliation: "Legal Advice JM",
      qr_mode: "dynamic",
      active: true,
    });
  });
});