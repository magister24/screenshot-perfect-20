import type { Json } from "@/integrations/supabase/types";

export function invoiceDocumentItems(items: unknown, total: number | null) {
  const lines = Array.isArray(items)
    ? items.flatMap((item: unknown) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) return [];
        const row = item as Record<string, unknown>;
        if (typeof row["description"] !== "string" || !row["description"].trim()) return [];
        const rawPrice = row["amount"] ?? row["unit_price"] ?? row["unitPrice"];
        if ((typeof rawPrice !== "number" && typeof rawPrice !== "string") || rawPrice === "")
          return [];
        const unitPrice = Number(rawPrice);
        const quantity = Number(row["qty"] ?? row["quantity"] ?? 1);
        return Number.isFinite(unitPrice) && Number.isFinite(quantity) && quantity > 0
          ? [{ description: row["description"].trim(), unitPrice, quantity }]
          : [];
      })
    : [];
  return lines.length
    ? lines
    : [
        {
          description: "Biaya Penerbitan (Article Processing Charge)",
          unitPrice: total,
          quantity: 1,
        },
      ];
}

export function invoiceDocumentSetting(
  items: unknown,
  field: "invoice_city" | "invoice_signer_role" | "invoice_indexes",
) {
  const value: unknown = Array.isArray(items) ? items[0]?.[field] : undefined;
  return typeof value === "string" ? value.trim() : "";
}

export function invoiceItemsWithSignatory(
  existing: unknown,
  amount: number,
  oldTotal: unknown,
  metadata: Record<string, string>,
): Json {
  const first = Array.isArray(existing) ? existing[0] : undefined;
  if (
    Array.isArray(existing) &&
    oldTotal === amount &&
    first &&
    typeof first === "object" &&
    !Array.isArray(first)
  ) {
    return [{ ...first, ...metadata }, ...existing.slice(1)] as Json;
  }
  return [
    { description: "Biaya Penerbitan (Article Processing Charge)", amount, qty: 1, ...metadata },
  ];
}

export function invoiceCanExportPaid(status: unknown, remaining: unknown) {
  return status === "Paid" && typeof remaining === "number" && remaining === 0;
}
