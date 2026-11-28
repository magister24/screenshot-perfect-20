import { defaultReviewQuestions } from "@/lib/review-rubric";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type InvoiceTemplateItem = {
  description: string;
  quantity: string;
  unitPrice: string;
};

export type ManualTemplateItems = {
  questions: string[];
  invoiceItems: InvoiceTemplateItem[];
};

const defaultQuestions: Record<string, string[]> = {
  review: defaultReviewQuestions,
  loa: [
    "Apakah judul dan nama penulis sudah sesuai dengan naskah yang diterima?",
    "Apakah informasi edisi dan jadwal terbit sudah dikonfirmasi?",
  ],
};

export function readManualTemplateItems(
  type: unknown,
  source: Record<string, unknown> = {},
): ManualTemplateItems {
  const questions = source["questions"];
  const items = source["invoiceItems"];
  const legacyTotal =
    typeof source["detail2"] === "string" ? source["detail2"].trim().replace(/^rp\s*/i, "") : "";
  const legacyPrice = /^(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(legacyTotal)
    ? legacyTotal.replaceAll(".", "")
    : "";
  return {
    questions: Array.isArray(questions)
      ? questions.filter((question): question is string => typeof question === "string")
      : [...(defaultQuestions[String(type)] ?? [])],
    invoiceItems: Array.isArray(items)
      ? items.flatMap((item) => {
          if (!item || typeof item.description !== "string") return [];
          return [
            {
              description: item.description,
              quantity: String(item.quantity ?? "1"),
              unitPrice: String(item.unitPrice ?? ""),
            },
          ];
        })
      : [{ description: "Biaya pemrosesan artikel (APC)", quantity: "1", unitPrice: legacyPrice }],
  };
}

export function invoiceSubtotal({ quantity, unitPrice }: InvoiceTemplateItem) {
  return Number(quantity) * Number(unitPrice);
}

export function invoiceTotal(items: InvoiceTemplateItem[]) {
  return items.reduce((total, item) => total + invoiceSubtotal(item), 0);
}

export function ManualTemplateItemFields({
  type,
  items,
  onChange,
}: {
  type: string | undefined;
  items: ManualTemplateItems;
  onChange: (items: ManualTemplateItems) => void;
}) {
  if (type === "review" || type === "loa") {
    return (
      <fieldset className="space-y-3">
        <legend className="mb-2 text-sm font-semibold">
          {type === "review" ? "Pertanyaan review" : "Pertanyaan dan poin konfirmasi LoA"}
        </legend>
        {type === "review" &&
          (items.questions.length !== defaultReviewQuestions.length ||
            !items.questions.every(
              (question, index) => question === defaultReviewQuestions[index],
            )) && (
            <Button
              type="button"
              variant="outline"
              onClick={() => onChange({ ...items, questions: [...defaultReviewQuestions] })}
            >
              Gunakan pertanyaan acuan
            </Button>
          )}
        {items.questions.map((question, index) => (
          <div className="flex items-end gap-2" key={index}>
            <div className="flex-1">
              <Label htmlFor={`template-question-${index}`}>Item {index + 1}</Label>
              <Textarea
                id={`template-question-${index}`}
                rows={2}
                required
                value={question}
                onChange={(event) =>
                  onChange({
                    ...items,
                    questions: items.questions.map((entry, position) =>
                      position === index ? event.target.value : entry,
                    ),
                  })
                }
              />
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={`Hapus item ${index + 1}`}
              onClick={() =>
                onChange({
                  ...items,
                  questions: items.questions.filter((_, position) => position !== index),
                })
              }
            >
              <Trash2 />
            </Button>
          </div>
        ))}
        <Button
          type="button"
          variant="outline"
          onClick={() => onChange({ ...items, questions: [...items.questions, ""] })}
        >
          <Plus /> Tambah item
        </Button>
      </fieldset>
    );
  }

  if (type !== "invoice") return null;
  return (
    <fieldset className="space-y-3">
      <legend className="mb-2 text-sm font-semibold">Rincian biaya invoice</legend>
      {items.invoiceItems.map((item, index) => {
        function update(field: keyof InvoiceTemplateItem, value: string) {
          onChange({
            ...items,
            invoiceItems: items.invoiceItems.map((entry, position) =>
              position === index ? { ...entry, [field]: value } : entry,
            ),
          });
        }
        return (
          <div className="grid gap-3 rounded-md border p-3 sm:grid-cols-2" key={index}>
            <div className="flex items-end gap-2 sm:col-span-2">
              <div className="flex-1">
                <Label htmlFor={`template-charge-${index}`}>Uraian biaya {index + 1}</Label>
                <Input
                  id={`template-charge-${index}`}
                  required
                  value={item.description}
                  onChange={(event) => update("description", event.target.value)}
                />
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={`Hapus biaya ${index + 1}`}
                onClick={() =>
                  onChange({
                    ...items,
                    invoiceItems: items.invoiceItems.filter((_, position) => position !== index),
                  })
                }
              >
                <Trash2 />
              </Button>
            </div>
            <div>
              <Label htmlFor={`template-quantity-${index}`}>Jumlah</Label>
              <Input
                id={`template-quantity-${index}`}
                type="number"
                required
                min={1}
                step={1}
                value={item.quantity}
                onChange={(event) => update("quantity", event.target.value)}
              />
            </div>
            <div>
              <Label htmlFor={`template-price-${index}`}>Harga satuan (Rp)</Label>
              <Input
                id={`template-price-${index}`}
                type="number"
                min={0}
                step={1}
                value={item.unitPrice}
                onChange={(event) => update("unitPrice", event.target.value)}
              />
            </div>
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          onChange({
            ...items,
            invoiceItems: [
              ...items.invoiceItems,
              { description: "", quantity: "1", unitPrice: "" },
            ],
          })
        }
      >
        <Plus /> Tambah biaya
      </Button>
    </fieldset>
  );
}
